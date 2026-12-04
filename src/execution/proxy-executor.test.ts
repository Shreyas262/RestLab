import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { FAILURE_CODES, FAILURE_MESSAGES } from "@/domain/errors/failure-codes";
import { createProcessingError } from "@/domain/errors/processing-errors";
import { makeRequest, row } from "@/test/fixtures/requests";
import { makeResponse } from "@/test/fixtures/responses";
import { executeInBrowser } from "./browser-executor";
import { PROXY_FAILURE_STATUS, type ProxyEnvelope } from "./contract/envelope";
import { PROXY_CALL_TIMEOUT_MS } from "./limits";
import { executeThroughProxy } from "./proxy-executor";

const fetchMock = vi.fn<typeof fetch>();
const never = new AbortController().signal;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

function replyWith(envelope: ProxyEnvelope, status = 200) {
  fetchMock.mockResolvedValue(Response.json(envelope, { status }));
}

function proxied(overrides: Parameters<typeof makeResponse>[0] = {}) {
  return makeResponse({ strategy: "proxy", ...overrides });
}

function hangUntilAborted() {
  fetchMock.mockImplementation(
    (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      }),
  );
}

function failure(code: keyof typeof FAILURE_MESSAGES) {
  return {
    kind: "failure",
    failure: { code, message: FAILURE_MESSAGES[code] },
    strategy: "proxy",
  };
}

describe("executeThroughProxy (FR-04, FR-06, NFR-04)", () => {
  test("posts the request as JSON to the proxy, uncached", async () => {
    replyWith({ ok: true, response: proxied() });
    const request = makeRequest({
      method: "POST",
      headers: [row("X-Custom", "yes")],
      body: { type: "json", content: "{}" },
      strategy: "proxy",
    });

    await executeThroughProxy(request, never);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("/api/execute");
    expect(init).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
    expect(JSON.parse(String(init?.body))).toEqual(request);
  });

  test.each([200, 404, 429, 500])(
    "returns an upstream %i as a response with its parsed body",
    async (status) => {
      const response = proxied({
        status,
        contentType: "application/json",
        bodyClass: "json",
        rawBody: '{"id":1}',
        sizeBytes: 8,
      });
      replyWith({ ok: true, response });

      await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual({
        kind: "response",
        response: { ...response, parsedBody: { id: 1 } },
      });
    },
  );

  test("keeps the raw body and the processing error of malformed JSON", async () => {
    const response = proxied({
      bodyClass: "json",
      rawBody: "{",
      processingError: createProcessingError("JSON_PARSE_ERROR"),
    });
    replyWith({ ok: true, response });

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual({
      kind: "response",
      response,
    });
  });

  test("does not parse a text body that looks like JSON", async () => {
    const response = proxied({ bodyClass: "text", rawBody: "{}" });
    replyWith({ ok: true, response });

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual({
      kind: "response",
      response,
    });
  });

  test.each(["image", "binary"] as const)(
    "keeps the bytes of a body of class %s",
    async (bodyClass) => {
      const response = proxied({ bodyClass, bodyBase64: "AAEC" });
      replyWith({ ok: true, response });

      await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual({
        kind: "response",
        response,
      });
    },
  );

  test.each(FAILURE_CODES)(
    "maps %s and uses the client's own message",
    async (code) => {
      replyWith(
        { ok: false, error: { code, message: "connect 10.1.2.3" } },
        PROXY_FAILURE_STATUS[code],
      );

      await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
        failure(code),
      );
    },
  );

  test.each([
    ["an HTML error page", "<html>502</html>"],
    ["an empty reply", ""],
    ["JSON without an envelope", "{}"],
    ["a null reply", "null"],
    ["an incomplete response", '{"ok":true,"response":{"status":200}}'],
    [
      "an unknown failure code",
      '{"ok":false,"error":{"code":"X","message":""}}',
    ],
  ])("maps %s to INTERNAL_ERROR", async (_name, text) => {
    fetchMock.mockResolvedValue(new Response(text, { status: 502 }));

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
      failure("INTERNAL_ERROR"),
    );
  });

  test("sends nothing where the proxy is off (ADR-039)", async () => {
    vi.stubEnv("RESTLAB_PROXY", "off");

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
      failure("PROXY_UNAVAILABLE"),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("maps a 429 that did not come from the proxy to RATE_LIMITED", async () => {
    fetchMock.mockResolvedValue(
      new Response("Too Many Requests", { status: 429 }),
    );

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
      failure("RATE_LIMITED"),
    );
  });

  test("maps an unreachable proxy to NETWORK_ERROR and does not retry", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
      failure("NETWORK_ERROR"),
    );
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  test("maps a reply that breaks off to NETWORK_ERROR", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(new TypeError("network lost"));
      },
    });
    fetchMock.mockResolvedValue(new Response(body));

    await expect(executeThroughProxy(makeRequest(), never)).resolves.toEqual(
      failure("NETWORK_ERROR"),
    );
  });

  test("fails with TIMEOUT at its own limit and not before", async () => {
    vi.useFakeTimers();
    hangUntilAborted();
    const settled = vi.fn();

    const pending = executeThroughProxy(makeRequest(), never).then((result) => {
      settled();
      return result;
    });
    await vi.advanceTimersByTimeAsync(PROXY_CALL_TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toEqual(failure("TIMEOUT"));
  });

  test("fails with CANCELLED when the caller aborts", async () => {
    hangUntilAborted();
    const controller = new AbortController();

    const pending = executeThroughProxy(makeRequest(), controller.signal);
    controller.abort();

    await expect(pending).resolves.toEqual(failure("CANCELLED"));
  });

  test("returns CANCELLED without calling the proxy when already aborted", async () => {
    await expect(
      executeThroughProxy(makeRequest(), AbortSignal.abort()),
    ).resolves.toEqual(failure("CANCELLED"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("leaves no timer or listener behind", async () => {
    vi.useFakeTimers();
    replyWith({ ok: true, response: proxied() });
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, "removeEventListener");

    await executeThroughProxy(makeRequest(), controller.signal);

    expect(vi.getTimerCount()).toBe(0);
    expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
  });
});

describe("both executors (FR-04)", () => {
  test("return the same fields for the same upstream response", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('{"id":1}', {
        status: 404,
        statusText: "Not Found",
        headers: { "Content-Type": "application/json" },
      }),
    );
    const direct = await executeInBrowser(makeRequest(), never);
    if (direct.kind !== "response") throw new Error("expected a response");

    replyWith({
      ok: true,
      response: {
        ...direct.response,
        parsedBody: undefined,
        strategy: "proxy",
      },
    });
    const viaProxy = await executeThroughProxy(makeRequest(), never);

    expect(viaProxy).toStrictEqual({
      kind: "response",
      response: { ...direct.response, strategy: "proxy" },
    });
  });
});
