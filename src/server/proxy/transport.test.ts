import type { IncomingMessage, RequestListener } from "node:http";
import {
  brotliCompressSync,
  deflateRawSync,
  deflateSync,
  gzipSync,
} from "node:zlib";
import { afterEach, describe, expect, test, vi } from "vitest";
import { MAX_RESPONSE_BYTES } from "@/execution/limits";
import { startUpstream, type UpstreamServer } from "@/test/upstream-server";
import { ProxyFailureError } from "./failure";
import { createTransport, type UpstreamRequest } from "./transport";
import type { ResolveHost } from "./validating-lookup";

const LOOPBACK = { address: "127.0.0.1", family: 4 };
const HOST = "api.example.com";

let upstream: UpstreamServer | undefined;

afterEach(async () => {
  await upstream?.close();
  upstream = undefined;
});

async function serve(listener: RequestListener) {
  upstream = await startUpstream(listener);
  return new URL(`http://${HOST}:${upstream.port}/`);
}

/** The real policy blocks loopback, so these tests allow it to reach the local server. */
const send = createTransport({
  resolve: async () => [LOOPBACK],
  isBlocked: () => false,
});

function hop(
  url: URL,
  overrides: Partial<UpstreamRequest> = {},
): UpstreamRequest {
  return { url, method: "GET", headers: [], body: null, ...overrides };
}

const never = new AbortController().signal;

async function readText(message: IncomingMessage) {
  const chunks: Uint8Array[] = [];
  for await (const chunk of message) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

describe("transport (FR-04, NFR-05)", () => {
  test("sends the method, path, headers, and body, and adds only its own headers", async () => {
    const received = vi.fn();
    const url = await serve(async (request, response) => {
      received({
        method: request.method,
        url: request.url,
        headers: request.headers,
        body: await readText(request),
      });
      response.end();
    });

    const response = await send(
      hop(new URL("/items?q=a%20b", url), {
        method: "DELETE",
        headers: [["X-Custom", "yes"]],
        body: "héllo",
      }),
      never,
    );
    await response.readBody();

    expect(received).toHaveBeenCalledExactlyOnceWith({
      method: "DELETE",
      url: "/items?q=a%20b",
      headers: {
        host: url.host,
        connection: "close",
        "accept-encoding": "gzip, deflate, br",
        "user-agent": "RestLab",
        "restlab-proxy": "1",
        "content-length": "6",
        "x-custom": "yes",
      },
      body: "héllo",
    });
  });

  test("sends the user's User-Agent instead of the default", async () => {
    const received = vi.fn();
    const url = await serve((request, response) => {
      received(request.headers["user-agent"]);
      response.end();
    });

    const response = await send(
      hop(url, { headers: [["user-agent", "my-client/1.0"]] }),
      never,
    );
    await response.readBody();

    expect(received).toHaveBeenCalledExactlyOnceWith("my-client/1.0");
  });

  test("marks every request as sent by the proxy, whatever the user sets", async () => {
    const received = vi.fn();
    const url = await serve((request, response) => {
      received(request.headers["restlab-proxy"]);
      response.end();
    });

    const response = await send(
      hop(url, { headers: [["restlab-proxy", "other"]] }),
      never,
    );
    await response.readBody();

    expect(received).toHaveBeenCalledExactlyOnceWith("1");
  });

  test("returns the status, reason phrase, headers, and body of an error response", async () => {
    const url = await serve((_request, response) => {
      response.statusCode = 404;
      response.statusMessage = "Nothing Here";
      response.setHeader("X-Repeated", ["one", "two"]);
      response.setHeader("Set-Cookie", [
        "a=1; Expires=Wed, 01 Jan 2031 00:00:00 GMT",
        "b=2",
      ]);
      response.end("missing");
    });

    const response = await send(hop(url), never);

    expect(response).toMatchObject({ status: 404, statusText: "Nothing Here" });
    expect(response.headers).toEqual(
      expect.arrayContaining([
        ["set-cookie", "a=1; Expires=Wed, 01 Jan 2031 00:00:00 GMT"],
        ["set-cookie", "b=2"],
        ["x-repeated", "one, two"],
      ]),
    );
    expect(Buffer.from(await response.readBody()).toString()).toBe("missing");
  });

  test("does not follow a redirect", async () => {
    const listener = vi.fn<RequestListener>((_request, response) => {
      response.writeHead(302, { Location: "/next" }).end();
    });
    const url = await serve(listener);

    const response = await send(hop(url), never);
    response.discard();

    expect(response.status).toBe(302);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["gzip", gzipSync("decoded")],
    ["x-gzip", gzipSync("decoded")],
    ["GZIP", gzipSync("decoded")],
    ["deflate", deflateSync("decoded")],
    ["deflate (without its zlib header)", deflateRawSync("decoded")],
    ["gzip, deflate", deflateRawSync(gzipSync("decoded"))],
    ["br", brotliCompressSync("decoded")],
    ["gzip, br", brotliCompressSync(gzipSync("decoded"))],
    ["identity", Buffer.from("decoded")],
  ])("decodes a %s body", async (label, body) => {
    const encoding = label.replace(/ \(.*\)$/, "");
    const url = await serve((_request, response) => {
      response.writeHead(200, { "Content-Encoding": encoding }).end(body);
    });

    const response = await send(hop(url), never);

    expect(Buffer.from(await response.readBody()).toString()).toBe("decoded");
  });

  test("leaves a body with an unknown encoding as received", async () => {
    const url = await serve((_request, response) => {
      response.writeHead(200, { "Content-Encoding": "other" }).end("raw");
    });

    const response = await send(hop(url), never);

    expect(Buffer.from(await response.readBody()).toString()).toBe("raw");
  });

  test.each([
    [200, "gzip"],
    [204, "gzip"],
    [304, "gzip"],
    [200, "deflate"],
  ])(
    "reads an empty %i that declares %s encoding",
    async (status, encoding) => {
      const url = await serve((_request, response) => {
        response.writeHead(status, { "Content-Encoding": encoding }).end();
      });

      const response = await send(hop(url), never);

      await expect(response.readBody()).resolves.toHaveLength(0);
    },
  );

  test("fails on a body that does not match its encoding", async () => {
    const url = await serve((_request, response) => {
      response.writeHead(200, { "Content-Encoding": "gzip" }).end("not gzip");
    });

    const response = await send(hop(url), never);

    await expect(response.readBody()).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test.each([
    ["with", deflateSync],
    ["without", deflateRawSync],
  ])(
    "ignores bytes after a deflate body %s its zlib header",
    async (_label, pack) => {
      const url = await serve((_request, response) => {
        response.writeHead(200, { "Content-Encoding": "deflate" });
        response.write(Buffer.concat([pack("decoded"), Buffer.from("extra")]));
        setImmediate(() => response.end("more"));
      });

      const response = await send(hop(url), never);

      expect(Buffer.from(await response.readBody()).toString()).toBe("decoded");
    },
  );

  test("fails on a deflate body that is neither form", async () => {
    const url = await serve((_request, response) => {
      response
        .writeHead(200, { "Content-Encoding": "deflate" })
        .end(Buffer.alloc(64, 0xff));
    });

    const response = await send(hop(url), never);

    await expect(response.readBody()).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("refuses a long chain of encodings", async () => {
    const chain = Array.from({ length: 50 }, () => "gzip").join(", ");
    const url = await serve((_request, response) => {
      response.writeHead(200, { "Content-Encoding": chain }).end();
    });

    const response = await send(hop(url), never);

    await expect(response.readBody()).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("reads a body of exactly the size limit", async () => {
    const url = await serve((_request, response) => {
      response.end(Buffer.alloc(MAX_RESPONSE_BYTES));
    });

    const response = await send(hop(url), never);

    expect((await response.readBody()).length).toBe(MAX_RESPONSE_BYTES);
  });

  test("stops a body one byte over the size limit", async () => {
    const url = await serve((_request, response) => {
      response.end(Buffer.alloc(MAX_RESPONSE_BYTES + 1));
    });

    const response = await send(hop(url), never);

    await expect(response.readBody()).rejects.toMatchObject({
      code: "RESPONSE_TOO_LARGE",
    });
  });

  test.each([
    ["gzip", gzipSync],
    ["deflate", deflateSync],
    ["deflate", deflateRawSync],
  ])(
    "counts decoded bytes, so a %s bomb is stopped",
    async (encoding, pack) => {
      const bomb = pack(Buffer.alloc(MAX_RESPONSE_BYTES * 4));
      expect(bomb.length).toBeLessThan(MAX_RESPONSE_BYTES / 10);
      const url = await serve((_request, response) => {
        response.writeHead(200, { "Content-Encoding": encoding }).end(bomb);
      });

      const response = await send(hop(url), never);

      await expect(response.readBody()).rejects.toMatchObject({
        code: "RESPONSE_TOO_LARGE",
      });
    },
  );

  test.each([
    ["TIMEOUT", new ProxyFailureError("TIMEOUT")],
    ["CANCELLED", undefined],
  ])(
    "fails with %s when aborted before the headers arrive",
    async (code, reason) => {
      const controller = new AbortController();
      const url = await serve(() => controller.abort(reason));

      await expect(send(hop(url), controller.signal)).rejects.toMatchObject({
        code,
      });
    },
  );

  test("fails with TIMEOUT when aborted while the body is arriving", async () => {
    const controller = new AbortController();
    const url = await serve((_request, response) => {
      response.write("partial");
    });

    const response = await send(hop(url), controller.signal);
    const body = response.readBody();
    controller.abort(new ProxyFailureError("TIMEOUT"));

    await expect(body).rejects.toMatchObject({ code: "TIMEOUT" });
  });

  test("fails with TIMEOUT when aborted while DNS is still resolving", async () => {
    const controller = new AbortController();
    const hanging = createTransport({
      resolve: () => {
        controller.abort(new ProxyFailureError("TIMEOUT"));
        return new Promise(() => undefined);
      },
    });

    await expect(
      hanging(hop(new URL(`http://${HOST}/`)), controller.signal),
    ).rejects.toMatchObject({ code: "TIMEOUT" });
  });

  test("does not start when already aborted", async () => {
    const resolve = vi.fn<ResolveHost>(async () => [LOOPBACK]);

    await expect(
      createTransport({ resolve })(
        hop(new URL(`http://${HOST}/`)),
        AbortSignal.abort(),
      ),
    ).rejects.toMatchObject({ code: "CANCELLED" });
    expect(resolve).not.toHaveBeenCalled();
  });

  test("reports a refused connection as unreachable", async () => {
    const url = await serve(() => undefined);
    await upstream?.close();
    upstream = undefined;

    await expect(send(hop(url), never)).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("refuses a switch to another protocol instead of waiting forever", async () => {
    const url = await serve((_request, response) => {
      response
        .writeHead(101, { Connection: "Upgrade", Upgrade: "websocket" })
        .end();
    });

    await expect(send(hop(url), never)).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("reports a TLS failure as unreachable", async () => {
    const url = await serve(() => undefined);
    url.protocol = "https:";

    await expect(send(hop(url), never)).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("reports a connection lost during the body as unreachable", async () => {
    const url = await serve((_request, response) => {
      response.writeHead(200, { "Content-Length": "100" });
      response.write("partial", () => response.destroy());
    });

    const response = await send(hop(url), never);

    await expect(response.readBody()).rejects.toMatchObject({
      code: "UPSTREAM_UNREACHABLE",
    });
  });

  test("opens no connection to a blocked address", async () => {
    const listener = vi.fn<RequestListener>((_request, response) => {
      response.end();
    });
    const url = await serve(listener);
    const guarded = createTransport({ resolve: async () => [LOOPBACK] });

    await expect(guarded(hop(url), never)).rejects.toMatchObject({
      code: "DESTINATION_BLOCKED",
    });
    expect(listener).not.toHaveBeenCalled();
  });

  test("resolves once and connects to the address it checked (DNS rebinding)", async () => {
    const listener = vi.fn<RequestListener>((_request, response) => {
      response.end("checked");
    });
    const url = await serve(listener);
    const resolve = vi
      .fn<ResolveHost>()
      .mockResolvedValueOnce([LOOPBACK])
      .mockResolvedValue([{ address: "10.0.0.1", family: 4 }]);
    const isBlocked = vi.fn((address: string) => address !== LOOPBACK.address);
    const rebinding = createTransport({ resolve, isBlocked });

    const response = await rebinding(hop(url), never);
    await response.readBody();

    expect(resolve).toHaveBeenCalledTimes(1);
    expect(isBlocked).toHaveBeenCalledExactlyOnceWith(LOOPBACK.address);
    expect(listener).toHaveBeenCalledTimes(1);

    // A later request resolves again, and the changed answer is refused.
    await expect(rebinding(hop(url), never)).rejects.toMatchObject({
      code: "DESTINATION_BLOCKED",
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
