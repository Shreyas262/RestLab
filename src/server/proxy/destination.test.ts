import { describe, expect, test } from "vitest";
import { checkDestination } from "./destination";
import { ProxyFailureError } from "./failure";

function codeFor(url: string): string | null {
  try {
    checkDestination(new URL(url));
    return null;
  } catch (error) {
    if (error instanceof ProxyFailureError) return error.code;
    throw error;
  }
}

describe("checkDestination (NFR-05)", () => {
  test.each([
    "http://example.com/",
    "https://example.com/path?q=1",
    "http://example.com:80/",
    "https://example.com:443/",
    "http://example.com:443/",
    "https://example.com:80/",
    "http://8.8.8.8/",
    "https://[2606:4700:4700::1111]/",
    "http://[::ffff:8.8.8.8]/",
    "https://localhost.example.com/",
    "https://notlocalhost/",
  ])("allows %s", (url) => {
    expect(codeFor(url)).toBeNull();
  });

  test.each([
    ["scheme", "ftp://example.com/"],
    ["scheme", "file:///etc/passwd"],
    ["scheme", "data:text/plain,hello"],
    ["username", "https://user@example.com/"],
    ["username and password", "https://user:secret@example.com/"],
    ["port", "http://example.com:8080/"],
    ["port", "http://example.com:22/"],
    ["port", "https://example.com:8443/"],
    ["name", "http://localhost/"],
    ["name", "http://LOCALHOST/"],
    ["name with trailing dot", "http://localhost./"],
    ["name", "http://app.localhost/"],
    ["metadata name", "http://metadata.google.internal/"],
    ["metadata name with trailing dot", "http://metadata.google.internal./"],
    ["metadata name", "http://metadata.goog/"],
    ["loopback", "http://127.0.0.1/"],
    ["trailing dot IPv4", "http://127.0.0.1./"],
    ["private", "http://10.0.0.1/"],
    ["private", "http://172.16.0.1/"],
    ["private", "http://192.168.1.1/"],
    ["metadata address", "http://169.254.169.254/latest/meta-data/"],
    ["unspecified", "http://0.0.0.0/"],
    ["carrier-grade NAT", "http://100.64.0.1/"],
    ["multicast", "http://224.0.0.1/"],
    ["IPv6 loopback", "http://[::1]/"],
    ["IPv6 unspecified", "http://[::]/"],
    ["IPv6 unique local", "http://[fd00::1]/"],
    ["IPv6 link-local", "http://[fe80::1]/"],
    ["IPv4-mapped IPv6", "http://[::ffff:127.0.0.1]/"],
    ["IPv4-mapped IPv6 in hex", "http://[::ffff:7f00:1]/"],
  ])("blocks by %s: %s", (_reason, url) => {
    expect(codeFor(url)).toBe("DESTINATION_BLOCKED");
  });

  test.each([
    ["decimal", "http://2130706433/"],
    ["octal", "http://0177.0.0.1/"],
    ["hex", "http://0x7f000001/"],
    ["mixed hex", "http://0x7f.1/"],
    ["shortened", "http://127.1/"],
    ["zero", "http://0/"],
    ["full-width digit", "http://１２７.0.0.1/"],
    ["decimal metadata", "http://2852039166/"],
  ])("blocks the %s notation of a blocked IPv4 address", (_notation, url) => {
    expect(codeFor(url)).toBe("DESTINATION_BLOCKED");
  });

  test("allows an alternative notation of a public address", () => {
    expect(codeFor("http://134744072/")).toBeNull();
  });
});
