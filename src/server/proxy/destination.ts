import "server-only";
import { isIP } from "node:net";
import { checkUrl } from "@/domain/request/url-rules";
import { isBlockedAddress } from "./address-policy";
import { ProxyFailureError } from "./failure";
import { ALLOWED_PORTS } from "./limits";

// These names resolve to blocked addresses anyway; refusing them here does not depend on DNS.
const BLOCKED_HOSTNAMES: ReadonlySet<string> = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata.goog",
]);

/**
 * Throws `DESTINATION_BLOCKED` unless the URL may be requested. Runs for the
 * first URL and for every redirect target. An IP literal never reaches the
 * validating lookup, so this is the only check it gets (ADR-030).
 */
export function checkDestination(url: URL): void {
  if (!isAllowed(url)) throw new ProxyFailureError("DESTINATION_BLOCKED");
}

function isAllowed(url: URL): boolean {
  // Scheme and credentials. A redirect target has not been through the request schema.
  if (checkUrl(url.href) !== null) return false;

  if (!ALLOWED_PORTS.has(portOf(url))) return false;

  // `URL` has already turned decimal, octal, hex, and shortened IPv4 into dotted form.
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (isIP(host) !== 0) return !isBlockedAddress(host);

  return !BLOCKED_HOSTNAMES.has(host) && !host.endsWith(".localhost");
}

function portOf(url: URL): number {
  if (url.port !== "") return Number(url.port);
  return url.protocol === "https:" ? 443 : 80;
}
