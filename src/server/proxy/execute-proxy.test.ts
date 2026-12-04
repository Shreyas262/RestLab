import { afterEach, describe, expect, test, vi } from "vitest";
import {
  FAILURE_MESSAGES,
  type FailureCode,
} from "@/domain/errors/failure-codes";
import type { RequestAuth } from "@/domain/request/schema";
import { executeInBrowser } from "@/execution/browser-executor";
import { REQUEST_TIMEOUT_MS } from "@/execution/limits";
import { makeRequest, row } from "@/test/fixtures/requests";
import { executeProxy } from "./execute-proxy";
import { ProxyFailureError } from "./failure";
import { MAX_FORWARDED_HEADERS, MAX_URL_LENGTH } from "./limits";
import type { SendHop, UpstreamResponse } from "./transport";

const never = new AbortController().signal;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function respond(overrides: Partial<UpstreamResponse> = {}): UpstreamResponse {
  return {
    status: 200,
    statusText: "OK",
    headers: [["content-type", "application/json"]],
    readBody: async () => new TextEncoder().encode('{"id":1}'),
    discard: () => undefined,
    ...overrides,
  };
}

/** Settles only when its signal aborts, as the real transport does. */
const hangUntilAborted: SendHop = (_hop, signal) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });

function failureEnvelope(code: FailureCode) {
  return { ok: false, error: { code, message: FAILURE_MESSAGES[code] } };
}

describe("executeProxy (FR-04, FR-06, NFR-05)", () => {
  test("returns a normalized response marked as proxied", async () => {
    const envelope = await executeProxy(makeRequest(), never, async () =>
      respond(),
    );

    expect(envelope).toMatchObject({
      ok: true,
      response: {
        status: 200,
        statusText: "OK",
        headers: [{ name: "content-type", value: "application/json" }],
        sizeBytes: 8,
        bodyClass: "json",
        parsedBody: { id: 1 },
        strategy: "proxy",
      },
    });
  });

  test.each([404, 500])(
    "returns an upstream %i in a success envelope",
    async (status) => {
      const envelope = await executeProxy(makeRequest(), never, async () =>
        respond({ status }),
      );

      expect(envelope).toMatchObject({
        ok: true,
        response: { status, rawBody: '{"id":1}' },
      });
    },
  );

  test("sends the final URL, the allowed headers, and the body", async () => {
    const send = vi.fn<SendHop>(async () => respond());

    await executeProxy(
      makeRequest({
        method: "POST",
        params: [row("q", "a b")],
        headers: [row("X-Custom", "yes"), row("Host", "internal.example")],
        body: { type: "json", content: "{}" },
        strategy: "proxy",
      }),
      never,
      send,
    );

    expect(send).toHaveBeenCalledExactlyOnceWith(
      {
        url: new URL("https://api.example.com/items?q=a%20b"),
        method: "POST",
        headers: [
          ["X-Custom", "yes"],
          ["Content-Type", "application/json"],
        ],
        body: "{}",
      },
      expect.any(AbortSignal),
    );
  });

  test.each<RequestAuth>([
    { type: "bearer", token: "tok" },
    { type: "basic", username: "ada", password: "pw" },
    { type: "apiKey", placement: "header", name: "X-Key", value: "k" },
    { type: "apiKey", placement: "query", name: "key", value: "k" },
  ])(
    "sends the same credentials as the browser for %j (FR-12)",
    async (auth) => {
      const fetchMock = vi.fn<typeof fetch>(async () => new Response("ok"));
      vi.stubGlobal("fetch", fetchMock);
      const send = vi.fn<SendHop>(async () => respond());

      await executeInBrowser(makeRequest({ auth }), never);
      await executeProxy(makeRequest({ auth }), never, send);

      const [url, init] = fetchMock.mock.calls[0] ?? [];
      expect(send.mock.calls[0]?.[0]).toMatchObject({
        url: new URL(String(url)),
        headers: init?.headers,
      });
      expect(`${String(url)} ${JSON.stringify(init?.headers)}`).toMatch(
        /key=k|X-Key|Authorization/,
      );
    },
  );

  test("sends an API key from the Auth tab, but not to another origin", async () => {
    const send = vi
      .fn<SendHop>()
      .mockResolvedValueOnce(
        respond({
          status: 302,
          headers: [["location", "https://other.example.com/"]],
        }),
      )
      .mockResolvedValueOnce(respond());
    const auth = {
      type: "apiKey",
      placement: "header",
      name: "X-API-Key",
      value: "secret",
    } as const;

    await executeProxy(makeRequest({ auth }), never, send);

    expect(send.mock.calls.map(([hop]) => hop.headers)).toEqual([
      [["X-API-Key", "secret"]],
      [],
    ]);
  });

  test("accepts the longest final URL and refuses one character more", async () => {
    const send = vi.fn<SendHop>(async () => respond());
    const longest = "https://api.example.com/?q=".padEnd(MAX_URL_LENGTH, "a");

    await expect(
      executeProxy(makeRequest({ url: longest }), never, send),
    ).resolves.toMatchObject({ ok: true });
    await expect(
      executeProxy(makeRequest({ url: `${longest}a` }), never, send),
    ).resolves.toEqual(failureEnvelope("INVALID_REQUEST"));
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("refuses headers over the limits before sending", async () => {
    const send = vi.fn<SendHop>(async () => respond());
    const headers = Array.from({ length: MAX_FORWARDED_HEADERS + 1 }, (_, i) =>
      row(`X-${i}`, "1"),
    );

    await expect(
      executeProxy(makeRequest({ headers }), never, send),
    ).resolves.toEqual(failureEnvelope("INVALID_REQUEST"));
    expect(send).not.toHaveBeenCalled();
  });

  test.each([
    "http://127.0.0.1/",
    "http://10.0.0.1/",
    "http://localhost/",
    "https://example.com:8443/",
  ])("gives the same answer for every blocked destination: %s", async (url) => {
    const send = vi.fn<SendHop>(async () => respond());

    await expect(
      executeProxy(makeRequest({ url }), never, send),
    ).resolves.toEqual(failureEnvelope("DESTINATION_BLOCKED"));
    expect(send).not.toHaveBeenCalled();
  });

  test.each(["UPSTREAM_UNREACHABLE", "DESTINATION_BLOCKED"] as const)(
    "reports %s from the transport",
    async (code) => {
      await expect(
        executeProxy(makeRequest(), never, async () => {
          throw new ProxyFailureError(code);
        }),
      ).resolves.toEqual(failureEnvelope(code));
    },
  );

  test("reports an oversized body", async () => {
    const readBody = async () => {
      throw new ProxyFailureError("RESPONSE_TOO_LARGE");
    };

    await expect(
      executeProxy(makeRequest(), never, async () => respond({ readBody })),
    ).resolves.toEqual(failureEnvelope("RESPONSE_TOO_LARGE"));
  });

  test("hides the details of an unexpected error", async () => {
    const envelope = await executeProxy(makeRequest(), never, async () => {
      throw new Error("connect ECONNREFUSED 10.1.2.3:443 at internal.example");
    });

    expect(envelope).toEqual(failureEnvelope("INTERNAL_ERROR"));
  });

  test("uses one timeout for the whole redirect chain", async () => {
    vi.useFakeTimers();
    const slowRedirect: SendHop = () =>
      new Promise((resolve) => {
        setTimeout(
          () =>
            resolve(respond({ status: 302, headers: [["location", "/next"]] })),
          REQUEST_TIMEOUT_MS - 1,
        );
      });
    const send = vi
      .fn<SendHop>()
      .mockImplementationOnce(slowRedirect)
      .mockImplementation(hangUntilAborted);

    const envelope = executeProxy(makeRequest(), never, send);
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS - 1);
    expect(send).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);

    await expect(envelope).resolves.toEqual(failureEnvelope("TIMEOUT"));
  });

  test("stops when the caller goes away", async () => {
    const controller = new AbortController();

    const envelope = executeProxy(
      makeRequest(),
      controller.signal,
      hangUntilAborted,
    );
    controller.abort();

    await expect(envelope).resolves.toEqual(failureEnvelope("CANCELLED"));
  });

  test("sends nothing when the caller has already gone", async () => {
    const send = vi.fn<SendHop>(async () => respond());

    await expect(
      executeProxy(makeRequest(), AbortSignal.abort(), send),
    ).resolves.toEqual(failureEnvelope("CANCELLED"));
    expect(send).not.toHaveBeenCalled();
  });

  test("leaves no timer running", async () => {
    vi.useFakeTimers();

    await executeProxy(makeRequest(), never, async () => respond());

    expect(vi.getTimerCount()).toBe(0);
  });
});
