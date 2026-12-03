import { afterEach, describe, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** The config reads the environment when it is loaded, as a build does. */
async function configuredProxy() {
  vi.resetModules();
  const { default: config } = await import("../../next.config");
  return config.env?.RESTLAB_PROXY;
}

describe("proxy switch (NFR-05, ADR-039)", () => {
  test("a build on Vercel has no proxy, whatever else is set", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("RESTLAB_PROXY", "on");

    await expect(configuredProxy()).resolves.toBe("off");
  });

  test("any other build has the proxy", async () => {
    vi.stubEnv("VERCEL", undefined);

    await expect(configuredProxy()).resolves.toBe("on");
  });
});
