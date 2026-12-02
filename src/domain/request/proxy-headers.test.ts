import { describe, expect, test } from "vitest";
import { row } from "@/test/fixtures/requests";
import { findStrippedHeaders } from "./proxy-headers";

describe("findStrippedHeaders (FR-01)", () => {
  test("reports the rows the proxy drops, with their position and name", () => {
    expect(
      findStrippedHeaders([
        row("Accept", "application/json"),
        row(" Host ", "internal.example"),
        row("accept-encoding", "gzip"),
      ]),
    ).toEqual([
      { index: 1, name: "Host" },
      { index: 2, name: "accept-encoding" },
    ]);
  });

  test("reports headers that Connection names", () => {
    expect(
      findStrippedHeaders([
        row("X-Trace", "1"),
        row("Connection", "close, x-trace"),
      ]),
    ).toEqual([
      { index: 0, name: "X-Trace" },
      { index: 1, name: "Connection" },
    ]);
  });

  test("ignores disabled rows, including a disabled Connection", () => {
    expect(
      findStrippedHeaders([
        row("Host", "internal.example", false),
        row("Connection", "x-trace", false),
        row("X-Trace", "1"),
      ]),
    ).toEqual([]);
  });

  test("ignores rows without a name and headers only browsers refuse", () => {
    expect(
      findStrippedHeaders([
        row("", "value"),
        row("Cookie", "a=1"),
        row("Origin", "https://example.com"),
        row("Referer", "https://example.com"),
      ]),
    ).toEqual([]);
  });
});
