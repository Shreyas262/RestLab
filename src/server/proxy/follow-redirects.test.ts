import { describe, expect, test, vi } from "vitest";
import { followRedirects } from "./follow-redirects";
import { MAX_REDIRECTS } from "./limits";
import type { SendHop, UpstreamRequest, UpstreamResponse } from "./transport";

const signal = new AbortController().signal;

function respond(status: number, location?: string) {
  return {
    status,
    statusText: "",
    headers: location === undefined ? [] : [["location", location]],
    readBody: async () => new Uint8Array(0),
    discard: vi.fn<() => void>(),
  } satisfies UpstreamResponse;
}

function sendInOrder(...responses: UpstreamResponse[]) {
  const send = vi.fn<SendHop>();
  for (const response of responses) send.mockResolvedValueOnce(response);
  return send;
}

function hop(overrides: Partial<UpstreamRequest> = {}): UpstreamRequest {
  return {
    url: new URL("https://api.example.com/start"),
    method: "GET",
    headers: [],
    body: null,
    ...overrides,
  };
}

function sentHop(send: ReturnType<typeof sendInOrder>, index: number) {
  const call = send.mock.calls[index];
  if (!call) throw new Error(`No hop ${index} was sent.`);
  return call[0];
}

describe("followRedirects (NFR-05)", () => {
  test("returns a response that is not a redirect", async () => {
    const final = respond(404);
    const send = sendInOrder(final);

    await expect(followRedirects(hop(), send, signal)).resolves.toBe(final);
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("checks the first destination before sending anything", async () => {
    const send = sendInOrder();

    await expect(
      followRedirects(hop({ url: new URL("http://127.0.0.1/") }), send, signal),
    ).rejects.toMatchObject({ code: "DESTINATION_BLOCKED" });
    expect(send).not.toHaveBeenCalled();
  });

  test.each([301, 302, 303, 307, 308])(
    "follows a %i to an allowed destination and discards its body",
    async (status) => {
      const redirect = respond(status, "https://www.example.com/next");
      const final = respond(200);
      const send = sendInOrder(redirect, final);

      await expect(followRedirects(hop(), send, signal)).resolves.toBe(final);
      expect(sentHop(send, 1).url.href).toBe("https://www.example.com/next");
      expect(redirect.discard).toHaveBeenCalledTimes(1);
    },
  );

  test("resolves a relative Location against the current URL", async () => {
    const send = sendInOrder(
      respond(302, "https://www.example.com/a/b"),
      respond(302, "../c?d=1"),
      respond(200),
    );

    await followRedirects(hop(), send, signal);

    expect(sentHop(send, 2).url.href).toBe("https://www.example.com/c?d=1");
  });

  // Node gives header bytes as Latin-1 characters, so "é" in UTF-8 arrives as two of them.
  test.each([
    ["a UTF-8 path", "/caf\u00c3\u00a9", "https://api.example.com/caf%C3%A9"],
    ["a Latin-1 path", "/caf\u00e9", "https://api.example.com/caf%E9"],
    [
      "a UTF-8 host",
      "https://caf\u00c3\u00a9.example.com/",
      "https://xn--caf-dma.example.com/",
    ],
    ["an encoded path", "/caf%C3%A9", "https://api.example.com/caf%C3%A9"],
  ])(
    "keeps the bytes of %s in Location",
    async (_label, location, expected) => {
      const send = sendInOrder(respond(302, location), respond(200));

      await followRedirects(hop(), send, signal);

      expect(sentHop(send, 1).url.href).toBe(expected);
    },
  );

  test.each([
    "http://169.254.169.254/latest/meta-data/",
    "http://localhost/",
    "http://[::ffff:127.0.0.1]/",
    "http://2130706433/",
    "https://api.example.com:8443/",
    "https://user:secret@api.example.com/",
    "ftp://api.example.com/",
  ])("refuses a redirect to %s", async (location) => {
    const redirect = respond(302, location);
    const send = sendInOrder(redirect);

    await expect(followRedirects(hop(), send, signal)).rejects.toMatchObject({
      code: "DESTINATION_BLOCKED",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(redirect.discard).toHaveBeenCalledTimes(1);
  });

  test("follows the maximum number of redirects", async () => {
    const final = respond(200);
    const send = sendInOrder(
      ...Array.from({ length: MAX_REDIRECTS }, () => respond(302, "/again")),
      final,
    );

    await expect(followRedirects(hop(), send, signal)).resolves.toBe(final);
  });

  test("refuses one redirect more than the maximum", async () => {
    const send = vi.fn<SendHop>(async () => respond(302, "/again"));

    await expect(followRedirects(hop(), send, signal)).rejects.toMatchObject({
      code: "TOO_MANY_REDIRECTS",
    });
    expect(send).toHaveBeenCalledTimes(MAX_REDIRECTS + 1);
  });

  test.each([
    ["no Location", 302, undefined],
    ["a Location that is not a URL", 302, "http://["],
    ["a status that is not a redirect", 304, "/next"],
  ])(
    "returns a 3xx with %s as the response",
    async (_case, status, location) => {
      const response = respond(status, location);
      const send = sendInOrder(response);

      await expect(followRedirects(hop(), send, signal)).resolves.toBe(
        response,
      );
      expect(response.discard).not.toHaveBeenCalled();
    },
  );

  const post = {
    method: "POST",
    headers: [
      ["Content-Type", "application/json"],
      ["X-Kept", "1"],
    ],
    body: "{}",
  } satisfies Partial<UpstreamRequest>;

  test.each([301, 302, 303])(
    "turns a POST into a GET without a body after a %i",
    async (status) => {
      const send = sendInOrder(respond(status, "/next"), respond(200));

      await followRedirects(hop(post), send, signal);

      expect(sentHop(send, 1)).toMatchObject({
        method: "GET",
        headers: [["X-Kept", "1"]],
        body: null,
      });
    },
  );

  test.each([
    ["POST", 307],
    ["POST", 308],
    ["PUT", 301],
    ["DELETE", 302],
  ] as const)(
    "keeps the method and body of a %s after a %i",
    async (method, status) => {
      const send = sendInOrder(respond(status, "/next"), respond(200));

      await followRedirects(hop({ ...post, method }), send, signal);

      expect(sentHop(send, 1)).toMatchObject({ ...post, method });
    },
  );

  test("turns a PUT into a GET after a 303", async () => {
    const send = sendInOrder(respond(303, "/next"), respond(200));

    await followRedirects(hop({ ...post, method: "PUT" }), send, signal);

    expect(sentHop(send, 1)).toMatchObject({ method: "GET", body: null });
  });

  const withCredentials = {
    headers: [
      ["authorization", "Bearer token"],
      ["Cookie", "a=1"],
      ["X-Kept", "1"],
    ],
  } satisfies Partial<UpstreamRequest>;

  test("keeps credentials on a redirect within the same origin", async () => {
    const send = sendInOrder(respond(302, "/next"), respond(200));

    await followRedirects(hop(withCredentials), send, signal);

    expect(sentHop(send, 1).headers).toEqual(withCredentials.headers);
  });

  test.each([
    ["another host", "https://other.example.com/"],
    ["plain HTTP on the same host", "http://api.example.com/"],
  ])("drops credentials on a redirect to %s", async (_case, location) => {
    const send = sendInOrder(respond(302, location), respond(200));

    await followRedirects(hop(withCredentials), send, signal);

    expect(sentHop(send, 1).headers).toEqual([["X-Kept", "1"]]);
  });

  test("drops the API key header of the Auth tab only on a redirect to another origin", async () => {
    const send = sendInOrder(
      respond(302, "/next"),
      respond(302, "https://other.example.com/"),
      respond(200),
    );
    const request = hop({
      headers: [
        ["x-api-key", "secret"],
        ["X-Kept", "1"],
      ],
    });

    await followRedirects(request, send, signal, "X-API-Key");

    expect(sentHop(send, 1).headers).toEqual(request.headers);
    expect(sentHop(send, 2).headers).toEqual([["X-Kept", "1"]]);
  });

  test("does not restore credentials when a later hop returns to the first origin", async () => {
    const send = sendInOrder(
      respond(302, "https://other.example.com/"),
      respond(302, "https://api.example.com/back"),
      respond(200),
    );

    await followRedirects(hop(withCredentials), send, signal);

    expect(sentHop(send, 2).headers).toEqual([["X-Kept", "1"]]);
  });
});
