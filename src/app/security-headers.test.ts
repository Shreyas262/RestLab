import { describe, expect, test } from "vitest";
import nextConfig from "../../next.config";

describe("security headers (NFR-05)", () => {
  test("every path is covered by one rule", async () => {
    const rules = await nextConfig.headers?.();

    expect(rules?.map((rule) => rule.source)).toEqual(["/:path*"]);
  });

  test("other sites cannot frame the app, and types are not guessed", async () => {
    const rules = await nextConfig.headers?.();
    const headers = new Map(
      rules?.[0]?.headers.map(({ key, value }) => [key, value]),
    );

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Content-Security-Policy")?.split("; ")).toEqual([
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'",
    ]);
  });
});
