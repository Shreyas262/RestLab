import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { logProxyCall } from "./log";

const info = vi.spyOn(console, "info");

beforeEach(() => {
  info.mockImplementation(() => undefined);
});

afterEach(() => {
  info.mockReset();
});

describe("logProxyCall (NFR-05)", () => {
  test("writes the outcome and the host", () => {
    logProxyCall({ outcome: "TIMEOUT", host: "api.example.com" });

    expect(info).toHaveBeenCalledExactlyOnceWith(
      "[proxy] TIMEOUT host=api.example.com",
    );
  });

  test("writes the outcome alone when there is no host", () => {
    logProxyCall({ outcome: "INVALID_REQUEST" });

    expect(info).toHaveBeenCalledExactlyOnceWith("[proxy] INVALID_REQUEST");
  });

  test("shortens a host longer than DNS allows", () => {
    logProxyCall({ outcome: "OK", host: "a".repeat(10_000) });

    expect(info).toHaveBeenCalledExactlyOnceWith(
      `[proxy] OK host=${"a".repeat(253)}`,
    );
  });
});
