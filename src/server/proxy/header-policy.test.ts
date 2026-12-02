import { describe, expect, test } from "vitest";
import { buildForwardHeaders } from "./header-policy";
import {
  MAX_FORWARDED_HEADERS,
  MAX_HEADER_VALUE_BYTES,
  MAX_HEADERS_TOTAL_BYTES,
} from "./limits";

const INVALID = expect.objectContaining({ code: "INVALID_REQUEST" });

describe("buildForwardHeaders (NFR-05)", () => {
  test("keeps the headers the user configured, including credentials", () => {
    const headers: [string, string][] = [
      ["Accept", "application/json"],
      ["Authorization", "Bearer token"],
      ["Cookie", "a=1"],
      ["X-Custom", "yes"],
    ];

    expect(buildForwardHeaders(headers)).toEqual(headers);
  });

  test.each([
    "Connection",
    "Keep-Alive",
    "Proxy-Connection",
    "Proxy-Authorization",
    "Transfer-Encoding",
    "TE",
    "Trailer",
    "Upgrade",
    "Host",
    "Content-Length",
    "Expect",
    "Accept-Encoding",
    "RestLab-Proxy",
    "hOsT",
  ])("strips %s", (name) => {
    expect(
      buildForwardHeaders([
        [name, "value"],
        ["X-Kept", "1"],
      ]),
    ).toEqual([["X-Kept", "1"]]);
  });

  test("strips headers named in Connection", () => {
    expect(
      buildForwardHeaders([
        ["X-Hop", "1"],
        ["Connection", "close, x-hop"],
        ["X-Kept", "1"],
      ]),
    ).toEqual([["X-Kept", "1"]]);
  });

  test("combines repeated headers as Fetch does", () => {
    expect(
      buildForwardHeaders([
        ["Accept", "text/plain"],
        ["accept", "text/html"],
        ["Cookie", "a=1"],
        ["Cookie", "b=2"],
      ]),
    ).toEqual([
      ["Accept", "text/plain, text/html"],
      ["Cookie", "a=1; b=2"],
    ]);
  });

  test.each(["snowman ☃", "control \u0001"])(
    "refuses the value %j, which cannot be sent",
    (value) => {
      expect(() => buildForwardHeaders([["X-Value", value]])).toThrow(INVALID);
    },
  );

  test("accepts the maximum number of headers and refuses one more", () => {
    const headers = Array.from(
      { length: MAX_FORWARDED_HEADERS },
      (_, index): [string, string] => [`X-${index}`, "1"],
    );

    expect(buildForwardHeaders(headers)).toHaveLength(MAX_FORWARDED_HEADERS);
    expect(() => buildForwardHeaders([...headers, ["X-More", "1"]])).toThrow(
      INVALID,
    );
  });

  test("accepts the longest value and refuses one byte more", () => {
    const longest = "a".repeat(MAX_HEADER_VALUE_BYTES);

    expect(buildForwardHeaders([["X-Long", longest]])).toHaveLength(1);
    expect(() => buildForwardHeaders([["X-Long", `${longest}a`]])).toThrow(
      INVALID,
    );
  });

  test("accepts the largest total and refuses one byte more", () => {
    const half = MAX_HEADERS_TOTAL_BYTES / 2;
    const first: [string, string] = ["A", "a".repeat(half - 1)];

    expect(
      buildForwardHeaders([first, ["B", "b".repeat(half - 1)]]),
    ).toHaveLength(2);
    expect(() =>
      buildForwardHeaders([first, ["BB", "b".repeat(half - 1)]]),
    ).toThrow(INVALID);
  });
});
