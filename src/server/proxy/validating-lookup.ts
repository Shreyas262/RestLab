import "server-only";
import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import type { LookupFunction } from "node:net";
import { isBlockedAddress } from "./address-policy";
import { ProxyFailureError } from "./failure";

export type ResolveHost = (hostname: string) => Promise<LookupAddress[]>;
export type IsBlocked = (address: string) => boolean;

const resolveHost: ResolveHost = (hostname) => lookup(hostname, { all: true });

/**
 * A `lookup` for `node:http` that resolves the name once and gives the
 * connection only addresses it has checked, so a second DNS answer cannot
 * change the destination (ADR-030). One blocked address refuses the whole name.
 */
export function createValidatingLookup(
  resolve: ResolveHost = resolveHost,
  isBlocked: IsBlocked = isBlockedAddress,
): LookupFunction {
  return (hostname, options, callback) => {
    resolveAllowed(hostname, resolve, isBlocked).then(
      ([first, ...rest]) => {
        if (options.all) callback(null, [first, ...rest]);
        else callback(null, first.address, first.family);
      },
      (error) => callback(error, []),
    );
  };
}

async function resolveAllowed(
  hostname: string,
  resolve: ResolveHost,
  isBlocked: IsBlocked,
): Promise<[LookupAddress, ...LookupAddress[]]> {
  let addresses: LookupAddress[];
  try {
    addresses = await resolve(hostname);
  } catch {
    throw new ProxyFailureError("UPSTREAM_UNREACHABLE");
  }

  const [first, ...rest] = addresses;
  if (first === undefined) throw new ProxyFailureError("UPSTREAM_UNREACHABLE");

  if (addresses.some(({ address }) => isBlocked(address))) {
    throw new ProxyFailureError("DESTINATION_BLOCKED");
  }
  return [first, ...rest];
}
