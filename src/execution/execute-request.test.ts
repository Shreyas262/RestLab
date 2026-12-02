import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { makeRequest } from "@/test/fixtures/requests";
import { makeResponse } from "@/test/fixtures/responses";
import { executeRequest } from "./execute-request";

const fetchMock = vi.fn<typeof fetch>();
const never = new AbortController().signal;

const TARGETS = [
  ["browser", "https://api.example.com/items"],
  ["proxy", "/api/execute"],
] as const;

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("executeRequest (FR-04)", () => {
  test.each(TARGETS)("the %s strategy calls %s", async (strategy, target) => {
    fetchMock.mockResolvedValue(
      strategy === "proxy"
        ? Response.json({ ok: true, response: makeResponse({ strategy }) })
        : new Response("{}"),
    );

    const result = await executeRequest(makeRequest({ strategy }), never);

    expect(result).toMatchObject({ kind: "response", response: { strategy } });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(target);
  });

  test.each(TARGETS)(
    "a failure of the %s strategy does not try the other one",
    async (strategy, target) => {
      fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

      const result = await executeRequest(makeRequest({ strategy }), never);

      expect(result).toMatchObject({
        kind: "failure",
        failure: { code: "NETWORK_ERROR" },
        strategy,
      });
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(fetchMock.mock.calls[0]?.[0]).toBe(target);
    },
  );
});
