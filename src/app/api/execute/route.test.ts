import { afterEach, expect, test, vi } from "vitest";
import * as route from "./route";

afterEach(() => {
  vi.restoreAllMocks();
});

// Next.js answers 405 for the methods a route does not export.
test("exports only POST (FR-04, NFR-05)", () => {
  expect(Object.keys(route)).toEqual(["POST"]);
});

test("answers an invalid call with a failure envelope (FR-06, NFR-05)", async () => {
  vi.spyOn(console, "info").mockImplementation(() => undefined);

  const reply = await route.POST(
    new Request("http://restlab.example/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    }),
  );

  expect(reply.status).toBe(400);
  await expect(reply.json()).resolves.toMatchObject({
    ok: false,
    error: { code: "INVALID_REQUEST" },
  });
});
