import { afterEach, describe, expect, test, vi } from "vitest";
import {
  FAILURE_MESSAGES,
  type FailureCode,
} from "@/domain/errors/failure-codes";
import type { RequestConfig } from "@/domain/request/schema";
import { proxyEnvelopeSchema } from "@/execution/contract/envelope";
import { makeRequest, row } from "@/test/fixtures/requests";
import { startUpstream } from "@/test/upstream-server";
import { ProxyFailureError } from "./failure";
import { handleExecute } from "./handle-execute";
import type { LogProxyCall } from "./log";
import { createRateLimiter } from "./rate-limit";
import {
  createTransport,
  type SendHop,
  type UpstreamResponse,
} from "./transport";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function call(
  body: RequestConfig | string = makeRequest({ strategy: "proxy" }),
  {
    headers = {},
    signal,
  }: { headers?: Record<string, string>; signal?: AbortSignal } = {},
) {
  return new Request("http://restlab.example/api/execute", {
    method: "POST",
    headers: {
      Host: "restlab.example",
      "Content-Type": "application/json",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
    signal,
  });
}

function respond(
  body = '{"id":1}',
  overrides: Partial<UpstreamResponse> = {},
): UpstreamResponse {
  return {
    status: 200,
    statusText: "OK",
    headers: [["content-type", "application/json"]],
    readBody: async () => new TextEncoder().encode(body),
    discard: () => undefined,
    ...overrides,
  };
}

function setUp(send: SendHop = async () => respond()) {
  return {
    send: vi.fn<SendHop>(send),
    log: vi.fn<LogProxyCall>(),
    limiter: createRateLimiter(),
  };
}

function failureEnvelope(code: FailureCode) {
  return { ok: false, error: { code, message: FAILURE_MESSAGES[code] } };
}

describe("handleExecute (FR-04, FR-06, NFR-05)", () => {
  test("answers with a success envelope that is not cached", async () => {
    const deps = setUp();

    const reply = await handleExecute(call(), deps);

    expect(reply.status).toBe(200);
    expect(reply.headers.get("content-type")).toContain("application/json");
    expect(reply.headers.get("cache-control")).toBe("no-store");
    const body: unknown = await reply.json();
    expect(proxyEnvelopeSchema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({
      ok: true,
      response: { status: 200, rawBody: '{"id":1}', strategy: "proxy" },
    });
    expect(deps.log).toHaveBeenCalledExactlyOnceWith({
      outcome: "OK",
      host: "api.example.com",
    });
  });

  test.each([404, 500])(
    "answers 200 for an upstream %i and keeps its body",
    async (status) => {
      const reply = await handleExecute(
        call(),
        setUp(async () => respond('{"error":"nope"}', { status })),
      );

      expect(reply.status).toBe(200);
      await expect(reply.json()).resolves.toMatchObject({
        ok: true,
        response: { status, rawBody: '{"error":"nope"}' },
      });
    },
  );

  test("leaves out the parsed body, so deeply nested JSON is not lost", async () => {
    const nested = "[".repeat(50_000) + "]".repeat(50_000);

    const reply = await handleExecute(
      call(),
      setUp(async () => respond(nested)),
    );

    expect(reply.status).toBe(200);
    const body = (await reply.json()) as { response: object };
    expect(body.response).toHaveProperty("rawBody", nested);
    expect(body.response).not.toHaveProperty("parsedBody");
  });

  test.each([
    ["text that is not JSON", "{", {}, "INVALID_REQUEST", 400],
    ["a body that is not a request", "{}", {}, "INVALID_REQUEST", 400],
    [
      "a wrong content type",
      undefined,
      { "Content-Type": "text/plain" },
      "INVALID_REQUEST",
      415,
    ],
    [
      "a call from another site",
      undefined,
      { "Sec-Fetch-Site": "cross-site" },
      "FORBIDDEN_ORIGIN",
      403,
    ],
    [
      "a call from another origin",
      undefined,
      { Origin: "http://other.example" },
      "FORBIDDEN_ORIGIN",
      403,
    ],
  ] as const)(
    "refuses %s without sending anything",
    async (_name, body, headers, code, status) => {
      const deps = setUp();

      const reply = await handleExecute(call(body, { headers }), deps);

      expect(reply.status).toBe(status);
      await expect(reply.json()).resolves.toEqual(failureEnvelope(code));
      expect(deps.send).not.toHaveBeenCalled();
      expect(deps.log).toHaveBeenCalledExactlyOnceWith({ outcome: code });
    },
  );

  test("refuses every call unread where the proxy is off (ADR-039)", async () => {
    vi.stubEnv("RESTLAB_PROXY", "off");
    const deps = setUp();
    const incoming = call();

    const reply = await handleExecute(incoming, deps);

    expect(reply.status).toBe(403);
    await expect(reply.json()).resolves.toEqual(
      failureEnvelope("PROXY_UNAVAILABLE"),
    );
    expect(incoming.bodyUsed).toBe(false);
    expect(deps.send).not.toHaveBeenCalled();
    expect(deps.log).toHaveBeenCalledExactlyOnceWith({
      outcome: "PROXY_UNAVAILABLE",
    });
  });

  test("refuses calls over the limit without sending anything", async () => {
    const deps = {
      ...setUp(),
      limiter: createRateLimiter({ perMinute: 1 }),
    };
    await handleExecute(call(), deps);

    const reply = await handleExecute(call(), deps);

    expect(reply.status).toBe(429);
    await expect(reply.json()).resolves.toEqual(
      failureEnvelope("RATE_LIMITED"),
    );
    expect(deps.send).toHaveBeenCalledOnce();
    expect(deps.log).toHaveBeenLastCalledWith({
      outcome: "RATE_LIMITED",
      host: "api.example.com",
    });
  });

  test("does not count calls that the incoming checks refuse", async () => {
    const deps = {
      ...setUp(),
      limiter: createRateLimiter({ perMinute: 1 }),
    };
    await handleExecute(call("{"), deps);

    expect((await handleExecute(call(), deps)).status).toBe(200);
  });

  test.each<[string, SendHop]>([
    ["a response", async () => respond()],
    [
      "a failure",
      async () => {
        throw new ProxyFailureError("TIMEOUT");
      },
    ],
  ])("frees the place of a running call after %s", async (_name, send) => {
    const deps = {
      ...setUp(send),
      limiter: createRateLimiter({ concurrent: 1 }),
    };
    await handleExecute(call(), deps);
    await handleExecute(call(), deps);

    expect(deps.send).toHaveBeenCalledTimes(2);
  });

  test("refuses a call that the proxy makes to itself", async () => {
    const inner = setUp();
    const upstream = await startUpstream(async (request, response) => {
      const headers = new Headers();
      for (let i = 0; i + 1 < request.rawHeaders.length; i += 2) {
        headers.append(request.rawHeaders[i], request.rawHeaders[i + 1]);
      }
      const reply = await handleExecute(
        new Request("http://restlab.example/api/execute", {
          method: "POST",
          headers,
          body: JSON.stringify(makeRequest()),
        }),
        inner,
      );
      response.statusCode = reply.status;
      response.end(await reply.text());
    });
    const transport = createTransport({
      resolve: async () => [{ address: "127.0.0.1", family: 4 }],
      isBlocked: () => false,
    });

    try {
      const reply = await handleExecute(
        call(
          makeRequest({
            method: "POST",
            url: "http://restlab.example/api/execute",
            headers: [row("Content-Type", "application/json")],
          }),
        ),
        {
          ...setUp(),
          // The policy allows only ports 80 and 443, so the port changes after it ran.
          send: (hop, signal) => {
            const url = new URL(hop.url);
            url.port = String(upstream.port);
            return transport({ ...hop, url }, signal);
          },
        },
      );

      await expect(reply.json()).resolves.toMatchObject({
        ok: true,
        response: {
          status: 403,
          rawBody: JSON.stringify(failureEnvelope("FORBIDDEN_ORIGIN")),
        },
      });
      expect(inner.send).not.toHaveBeenCalled();
    } finally {
      await upstream.close();
    }
  });

  test("refuses a blocked destination", async () => {
    const deps = setUp();

    const reply = await handleExecute(
      call(makeRequest({ url: "http://169.254.169.254/latest" })),
      deps,
    );

    expect(reply.status).toBe(403);
    await expect(reply.json()).resolves.toEqual(
      failureEnvelope("DESTINATION_BLOCKED"),
    );
    expect(deps.send).not.toHaveBeenCalled();
  });

  test.each([
    ["DESTINATION_BLOCKED", 403],
    ["TIMEOUT", 504],
    ["UPSTREAM_UNREACHABLE", 502],
    ["RESPONSE_TOO_LARGE", 502],
    ["TOO_MANY_REDIRECTS", 502],
  ] as const)("answers %s with status %i", async (code, status) => {
    const deps = setUp(async () => {
      throw new ProxyFailureError(code);
    });

    const reply = await handleExecute(call(), deps);

    expect(reply.status).toBe(status);
    await expect(reply.json()).resolves.toEqual(failureEnvelope(code));
    expect(deps.log).toHaveBeenCalledExactlyOnceWith({
      outcome: code,
      host: "api.example.com",
    });
  });

  test("hides the details of an unexpected error in the handler itself", async () => {
    const deps = setUp();
    const incoming = call();
    vi.spyOn(incoming, "headers", "get").mockImplementation(() => {
      throw new Error("secret detail at 10.1.2.3");
    });

    const reply = await handleExecute(incoming, deps);

    expect(reply.status).toBe(500);
    await expect(reply.json()).resolves.toEqual(
      failureEnvelope("INTERNAL_ERROR"),
    );
    expect(deps.log).toHaveBeenCalledExactlyOnceWith({
      outcome: "INTERNAL_ERROR",
    });
  });

  test("forwards nothing from the incoming call", async () => {
    const deps = setUp();

    await handleExecute(
      call(makeRequest({ headers: [row("X-Custom", "yes")] }), {
        headers: {
          Authorization: "Bearer visitor",
          Cookie: "theme=dark",
          "User-Agent": "visitor-browser",
          "X-Forwarded-For": "203.0.113.9",
        },
      }),
      deps,
    );

    expect(deps.send.mock.calls[0]?.[0].headers).toEqual([["X-Custom", "yes"]]);
  });

  test("stops the upstream request when the caller goes away", async () => {
    const controller = new AbortController();
    const deps = setUp(
      (_hop, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason));
        }),
    );

    const pending = handleExecute(
      call(undefined, { signal: controller.signal }),
      deps,
    );
    await vi.waitFor(() => expect(deps.send).toHaveBeenCalled());
    controller.abort();
    await pending;

    expect(deps.log).toHaveBeenCalledExactlyOnceWith({
      outcome: "CANCELLED",
      host: "api.example.com",
    });
  });

  test.each<[string, SendHop]>([
    [
      "a response",
      async () =>
        respond('{"token":"secret-response"}', {
          headers: [
            ["content-type", "application/json"],
            ["set-cookie", "session=secret-cookie"],
          ],
        }),
    ],
    [
      "an unexpected error",
      async () => {
        throw new Error("secret-error");
      },
    ],
  ])(
    "writes no request or response data to the log for %s",
    async (_n, send) => {
      const written: unknown[][] = [];
      for (const method of ["log", "info", "warn", "error", "debug"] as const) {
        vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
          written.push(args);
        });
      }

      await handleExecute(
        call(
          makeRequest({
            method: "POST",
            url: "https://api.example.com/secret-path?key=secret-query",
            params: [row("token", "secret-param")],
            auth: {
              type: "apiKey",
              placement: "query",
              name: "secret-name",
              value: "secret-key",
            },
            headers: [row("Authorization", "Bearer secret-header")],
            body: { type: "text", content: "secret-body" },
          }),
        ),
        { send },
      );

      expect(written).toHaveLength(1);
      const line = String(written[0]?.[0]);
      expect(line).toMatch(
        /^\[proxy\] (OK|INTERNAL_ERROR) host=api\.example\.com$/,
      );
      expect(JSON.stringify(written)).not.toContain("secret");
    },
  );
});
