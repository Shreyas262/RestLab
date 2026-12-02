import type { LookupAddress } from "node:dns";
import { describe, expect, test, vi } from "vitest";
import { createValidatingLookup, type ResolveHost } from "./validating-lookup";

const PUBLIC_V4 = { address: "93.184.215.14", family: 4 };
const PUBLIC_V6 = { address: "2606:4700:4700::1111", family: 6 };

function run(resolve: ResolveHost, options: { all?: boolean } = { all: true }) {
  return new Promise<{
    error: NodeJS.ErrnoException | null;
    address: string | LookupAddress[];
    family: number | undefined;
  }>((done) => {
    createValidatingLookup(resolve)(
      "api.example.com",
      options,
      (error, address, family) => done({ error, address, family }),
    );
  });
}

describe("createValidatingLookup (NFR-05)", () => {
  test("hands every validated address to the connection", async () => {
    const resolve = vi.fn<ResolveHost>(async () => [PUBLIC_V4, PUBLIC_V6]);

    const result = await run(resolve);

    expect(result.error).toBeNull();
    expect(result.address).toEqual([PUBLIC_V4, PUBLIC_V6]);
    expect(resolve).toHaveBeenCalledExactlyOnceWith("api.example.com");
  });

  test("hands over one validated address when only one is asked for", async () => {
    const result = await run(async () => [PUBLIC_V4, PUBLIC_V6], {});

    expect(result).toEqual({ error: null, ...PUBLIC_V4 });
  });

  test.each([
    ["a blocked address", [{ address: "127.0.0.1", family: 4 }]],
    ["a blocked IPv6 address", [{ address: "::1", family: 6 }]],
    [
      "an IPv4-mapped blocked address",
      [{ address: "::ffff:10.0.0.1", family: 6 }],
    ],
    [
      "allowed and blocked addresses, blocked last",
      [PUBLIC_V4, { address: "10.0.0.1", family: 4 }],
    ],
    [
      "allowed and blocked addresses, blocked first",
      [{ address: "169.254.169.254", family: 4 }, PUBLIC_V4],
    ],
  ])("refuses a name that resolves to %s", async (_case, addresses) => {
    const result = await run(async () => addresses);

    expect(result.error).toMatchObject({ code: "DESTINATION_BLOCKED" });
    expect(result.address).toEqual([]);
  });

  test("reports a DNS failure as unreachable", async () => {
    const result = await run(async () => {
      throw new Error("getaddrinfo ENOTFOUND api.example.com");
    });

    expect(result.error).toMatchObject({ code: "UPSTREAM_UNREACHABLE" });
  });

  test("reports a name without addresses as unreachable", async () => {
    const result = await run(async () => []);

    expect(result.error).toMatchObject({ code: "UPSTREAM_UNREACHABLE" });
  });
});
