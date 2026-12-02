import "server-only";
import { BlockList, isIP } from "node:net";

// API_INTEGRATION.md §6.4 item 5. Compared with the IANA special-purpose address
// registries of 2025-10-09.
const BLOCKED_IPV4_RANGES: readonly [network: string, prefix: number][] = [
  ["0.0.0.0", 8], // this network, unspecified
  ["10.0.0.0", 8], // private
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8], // loopback
  ["169.254.0.0", 16], // link-local, cloud metadata
  ["172.16.0.0", 12], // private
  ["192.0.0.0", 24], // IETF protocol assignments
  ["192.0.2.0", 24], // documentation
  ["192.88.99.0", 24], // 6to4 relay anycast, deprecated
  ["192.168.0.0", 16], // private
  ["198.18.0.0", 15], // benchmarking
  ["198.51.100.0", 24], // documentation
  ["203.0.113.0", 24], // documentation
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved, broadcast
];

const BLOCKED_IPV6_RANGES: readonly [network: string, prefix: number][] = [
  ["::", 96], // unspecified, loopback, IPv4-compatible
  ["64:ff9b::", 96], // NAT64, carries an IPv4 address
  ["64:ff9b:1::", 48], // NAT64 for local use, carries an IPv4 address
  ["100::", 64], // discard
  ["100:0:0:1::", 64], // dummy prefix
  ["2001::", 23], // IETF protocol assignments; Teredo in it carries an IPv4 address
  ["2001:db8::", 32], // documentation
  ["2002::", 16], // 6to4, carries an IPv4 address
  ["3fff::", 20], // documentation
  ["5f00::", 16], // segment routing
  ["fc00::", 7], // unique local
  ["fe80::", 10], // link-local
  ["fec0::", 10], // site-local, deprecated
  ["ff00::", 8], // multicast
];

const blockedIpv4 = new BlockList();
for (const [network, prefix] of BLOCKED_IPV4_RANGES) {
  blockedIpv4.addSubnet(network, prefix, "ipv4");
}

const blockedIpv6 = new BlockList();
for (const [network, prefix] of BLOCKED_IPV6_RANGES) {
  blockedIpv6.addSubnet(network, prefix, "ipv6");
}

/** Anything that is not a plain IP address is blocked, so an unexpected form cannot pass. */
export function isBlockedAddress(address: string): boolean {
  switch (isIP(address)) {
    case 4:
      return blockedIpv4.check(address, "ipv4");
    case 6: {
      // A zone identifier is valid to `isIP`, but only local addresses need one.
      if (address.includes("%")) return true;
      const mapped = mappedIpv4(address);
      return mapped === null
        ? blockedIpv6.check(address, "ipv6")
        : blockedIpv4.check(mapped, "ipv4");
    }
    default:
      return true;
  }
}

/** The IPv4 address inside an IPv4-mapped IPv6 address (`::ffff:0:0/96`), or null. */
function mappedIpv4(address: string): string | null {
  // The URL parser writes every spelling of the address in one canonical form.
  const canonical = new URL(`http://[${address}]/`).hostname;
  const match = /^\[::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})\]$/.exec(canonical);
  if (!match) return null;

  const high = parseInt(match[1], 16);
  const low = parseInt(match[2], 16);
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
}
