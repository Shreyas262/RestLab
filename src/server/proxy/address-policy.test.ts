import { describe, expect, test } from "vitest";
import { isBlockedAddress } from "./address-policy";

describe("isBlockedAddress (NFR-05)", () => {
  test.each([
    ["this network", "0.0.0.0", "0.255.255.255"],
    ["private 10/8", "10.0.0.0", "10.255.255.255"],
    ["carrier-grade NAT", "100.64.0.0", "100.127.255.255"],
    ["loopback", "127.0.0.0", "127.255.255.255"],
    ["link-local", "169.254.0.0", "169.254.255.255"],
    ["private 172.16/12", "172.16.0.0", "172.31.255.255"],
    ["IETF protocol assignments", "192.0.0.0", "192.0.0.255"],
    ["documentation 1", "192.0.2.0", "192.0.2.255"],
    ["6to4 relay anycast", "192.88.99.0", "192.88.99.255"],
    ["private 192.168/16", "192.168.0.0", "192.168.255.255"],
    ["benchmarking", "198.18.0.0", "198.19.255.255"],
    ["documentation 2", "198.51.100.0", "198.51.100.255"],
    ["documentation 3", "203.0.113.0", "203.0.113.255"],
    ["multicast", "224.0.0.0", "239.255.255.255"],
    ["reserved and broadcast", "240.0.0.0", "255.255.255.255"],
  ])("blocks IPv4 %s from %s to %s", (_range, first, last) => {
    expect(isBlockedAddress(first)).toBe(true);
    expect(isBlockedAddress(last)).toBe(true);
  });

  test("blocks the cloud metadata address", () => {
    expect(isBlockedAddress("169.254.169.254")).toBe(true);
  });

  test.each([
    "1.0.0.0",
    "8.8.8.8",
    "9.255.255.255",
    "11.0.0.0",
    "100.63.255.255",
    "100.128.0.0",
    "126.255.255.255",
    "128.0.0.0",
    "169.253.255.255",
    "169.255.0.0",
    "172.15.255.255",
    "172.32.0.0",
    "192.0.1.0",
    "192.0.3.0",
    "192.88.98.255",
    "192.88.100.0",
    "192.167.255.255",
    "192.169.0.0",
    "198.17.255.255",
    "198.20.0.0",
    "198.51.99.255",
    "198.51.101.0",
    "203.0.112.255",
    "203.0.114.0",
    "223.255.255.255",
  ])("allows public IPv4 %s", (address) => {
    expect(isBlockedAddress(address)).toBe(false);
  });

  test.each([
    ["unspecified", "::"],
    ["loopback", "::1"],
    ["loopback written in full", "0:0:0:0:0:0:0:1"],
    ["IPv4-compatible", "::7f00:1"],
    ["unique local, first", "fc00::"],
    ["unique local, AWS metadata", "fd00:ec2::254"],
    ["unique local, last", "fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff"],
    ["link-local, first", "fe80::"],
    ["link-local, last", "febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff"],
    ["site-local", "fec0::1"],
    ["multicast", "ff02::1"],
    ["documentation", "2001:db8::1"],
    ["documentation 2, first", "3fff::"],
    ["documentation 2, last", "3fff:fff:ffff:ffff:ffff:ffff:ffff:ffff"],
    ["segment routing, first", "5f00::"],
    ["segment routing, last", "5f00:ffff:ffff:ffff:ffff:ffff:ffff:ffff"],
    ["discard", "100::1"],
    ["dummy prefix", "100:0:0:1::1"],
    ["NAT64", "64:ff9b::7f00:1"],
    ["NAT64 local use", "64:ff9b:1::7f00:1"],
    ["6to4", "2002:7f00:1::"],
    ["Teredo", "2001::1"],
    ["benchmarking", "2001:2::1"],
    ["protocol assignments, last", "2001:1ff:ffff:ffff:ffff:ffff:ffff:ffff"],
  ])("blocks IPv6 %s (%s)", (_range, address) => {
    expect(isBlockedAddress(address)).toBe(true);
  });

  test.each([
    "2001:4860:4860::8888",
    "2606:4700:4700::1111",
    "2001:200::1",
    "2001:db7::1",
    "2001:db9::1",
    "2003::1",
    "3ffe:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
    "3fff:1000::",
    "5eff:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
    "5f01::",
  ])("allows public IPv6 %s", (address) => {
    expect(isBlockedAddress(address)).toBe(false);
  });

  test.each([
    ["::ffff:127.0.0.1", true],
    ["::ffff:7f00:1", true],
    ["0:0:0:0:0:ffff:7f00:1", true],
    ["::FFFF:10.0.0.1", true],
    ["::ffff:169.254.169.254", true],
    ["::ffff:8.8.8.8", false],
  ])("checks IPv4-mapped %s as its IPv4 address", (address, blocked) => {
    expect(isBlockedAddress(address)).toBe(blocked);
  });

  test.each(["", "example.com", "127.1", "fe80::1%eth0", "2606:4700::1%1"])(
    "blocks %j, which is not a plain address",
    (value) => {
      expect(isBlockedAddress(value)).toBe(true);
    },
  );
});
