import { describe, expect, test } from "vitest";
import { makeRequest } from "@/test/fixtures/requests";
import { readIncomingRequest } from "./incoming";
import { MAX_INCOMING_BODY_BYTES } from "./limits";

const ENDPOINT = "http://restlab.example/api/execute";
const CHUNK_BYTES = 65_536;

function post(
  body: BodyInit = JSON.stringify(makeRequest()),
  headers: Record<string, string> = {},
) {
  const init = {
    method: "POST",
    headers: {
      Host: "restlab.example",
      "Content-Type": "application/json",
      ...headers,
    },
    body,
    // Node requires this for a streamed body; the DOM types do not list it.
    duplex: "half",
  };
  return new Request(ENDPOINT, init);
}

/** A valid request padded with trailing spaces to an exact size. */
function paddedTo(size: number) {
  return JSON.stringify(makeRequest()).padEnd(size, " ");
}

function chunked(text: string, onPull?: () => void) {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      onPull?.();
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.slice(offset, offset + CHUNK_BYTES));
      offset += CHUNK_BYTES;
    },
  });
}

function rejection(code: string, status: number) {
  return { ok: false, status, failure: expect.objectContaining({ code }) };
}

describe("readIncomingRequest (NFR-05)", () => {
  test("returns the validated request", async () => {
    await expect(readIncomingRequest(post())).resolves.toEqual({
      ok: true,
      request: makeRequest(),
    });
  });

  test.each([
    "application/json",
    "application/json; charset=utf-8",
    "Application/JSON",
  ])("accepts the content type %s", async (contentType) => {
    const result = await readIncomingRequest(
      post(undefined, { "Content-Type": contentType }),
    );

    expect(result.ok).toBe(true);
  });

  test.each([
    "text/plain",
    "application/x-www-form-urlencoded",
    "text/plain; application/json",
    "application/json-patch+json",
    "",
  ])("refuses the content type %j with 415", async (contentType) => {
    await expect(
      readIncomingRequest(post(undefined, { "Content-Type": contentType })),
    ).resolves.toEqual(rejection("INVALID_REQUEST", 415));
  });

  test.each<[string, Record<string, string>]>([
    ["a same-origin fetch", { "Sec-Fetch-Site": "same-origin" }],
    ["a matching origin", { Origin: "http://restlab.example" }],
    [
      "an https origin when TLS ended before the server",
      { Origin: "https://restlab.example" },
    ],
    [
      "a matching origin with a port",
      { Origin: "http://localhost:3000", Host: "localhost:3000" },
    ],
    ["a caller that sends neither header", {}],
  ])("accepts %s", async (_case, headers) => {
    const result = await readIncomingRequest(post(undefined, headers));

    expect(result.ok).toBe(true);
  });

  test.each<[string, Record<string, string>]>([
    ["a cross-site fetch", { "Sec-Fetch-Site": "cross-site" }],
    ["a same-site fetch", { "Sec-Fetch-Site": "same-site" }],
    ["a fetch with site none", { "Sec-Fetch-Site": "none" }],
    ["another origin", { Origin: "https://evil.example" }],
    ["another port", { Origin: "http://restlab.example:8080" }],
    ["a longer host", { Origin: "https://restlab.example.evil.example" }],
    ["an opaque origin", { Origin: "null" }],
    ["a call from the proxy itself", { "RestLab-Proxy": "1" }],
    ["a call with an empty proxy marker", { "RestLab-Proxy": "" }],
    [
      "another origin that claims same-origin",
      { "Sec-Fetch-Site": "same-origin", Origin: "https://evil.example" },
    ],
  ])("refuses %s", async (_case, headers) => {
    await expect(
      readIncomingRequest(post(undefined, headers)),
    ).resolves.toEqual(rejection("FORBIDDEN_ORIGIN", 403));
  });

  test("checks the content type, then the origin, then the body", async () => {
    const Origin = "https://evil.example";

    await expect(
      readIncomingRequest(
        post("not json", { "Content-Type": "text/plain", Origin }),
      ),
    ).resolves.toEqual(rejection("INVALID_REQUEST", 415));
    await expect(
      readIncomingRequest(post("not json", { Origin })),
    ).resolves.toEqual(rejection("FORBIDDEN_ORIGIN", 403));
  });

  test("accepts a body of exactly the size limit", async () => {
    const result = await readIncomingRequest(
      post(chunked(paddedTo(MAX_INCOMING_BODY_BYTES))),
    );

    expect(result.ok).toBe(true);
  });

  test("refuses a body one byte over the size limit", async () => {
    await expect(
      readIncomingRequest(post(chunked(paddedTo(MAX_INCOMING_BODY_BYTES + 1)))),
    ).resolves.toEqual(rejection("INVALID_REQUEST", 400));
  });

  test("stops reading an oversized body early, whatever length it declares", async () => {
    let pulls = 0;
    const body = chunked(paddedTo(MAX_INCOMING_BODY_BYTES * 4), () => {
      pulls += 1;
    });

    await expect(
      readIncomingRequest(post(body, { "Content-Length": "10" })),
    ).resolves.toEqual(rejection("INVALID_REQUEST", 400));
    expect(pulls).toBeLessThan((MAX_INCOMING_BODY_BYTES * 2) / CHUNK_BYTES);
  });

  test("refuses a declared length over the limit without reading the body", async () => {
    const request = post(undefined, {
      "Content-Length": String(MAX_INCOMING_BODY_BYTES + 1),
    });

    await expect(readIncomingRequest(request)).resolves.toEqual(
      rejection("INVALID_REQUEST", 400),
    );
    expect(request.bodyUsed).toBe(false);
  });

  test.each<[string, BodyInit]>([
    ["an empty body", ""],
    ["malformed JSON", "{"],
    ["invalid UTF-8", new Uint8Array([0x22, 0xff, 0x22])],
    ["the wrong shape", JSON.stringify({ url: "https://example.com" })],
    [
      "a URL with credentials",
      JSON.stringify(makeRequest({ url: "https://user:secret@example.com/" })),
    ],
    [
      "a scheme that is not allowed",
      JSON.stringify(makeRequest({ url: "file:///etc/passwd" })),
    ],
  ])("refuses %s", async (_case, body) => {
    await expect(readIncomingRequest(post(body))).resolves.toEqual(
      rejection("INVALID_REQUEST", 400),
    );
  });

  test("refuses a body that fails while it is read", async () => {
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(new Error("client went away"));
      },
    });

    await expect(readIncomingRequest(post(body))).resolves.toEqual(
      rejection("INVALID_REQUEST", 400),
    );
  });
});
