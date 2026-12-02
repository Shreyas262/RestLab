import "server-only";
import { validateHeaderValue } from "node:http";
import { ProxyFailureError } from "./failure";
import {
  MAX_FORWARDED_HEADERS,
  MAX_HEADER_VALUE_BYTES,
  MAX_HEADERS_TOTAL_BYTES,
} from "./limits";

export type HeaderList = readonly (readonly [name: string, value: string])[];

const STRIPPED_HEADERS: ReadonlySet<string> = new Set([
  // Hop-by-hop
  "connection",
  "keep-alive",
  "proxy-authorization",
  "proxy-connection",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  // Set by the transport, or changes how the connection behaves
  "accept-encoding",
  "content-length",
  "expect",
  "host",
]);

/**
 * The headers to send upstream, built only from the user's configuration
 * (API_INTEGRATION.md §6.5). Throws `INVALID_REQUEST` when they break a limit
 * or cannot be sent.
 */
export function buildForwardHeaders(headers: HeaderList): HeaderList {
  const namedInConnection = new Set(
    headers
      .filter(([name]) => name.toLowerCase() === "connection")
      .flatMap(([, value]) => value.split(","))
      .map((name) => name.trim().toLowerCase()),
  );

  const kept = headers.filter(([name]) => {
    const key = name.toLowerCase();
    return !STRIPPED_HEADERS.has(key) && !namedInConnection.has(key);
  });

  checkLimits(kept);
  return combineRepeated(kept);
}

function checkLimits(headers: HeaderList): void {
  let total = 0;
  for (const [name, value] of headers) {
    try {
      validateHeaderValue(name, value);
    } catch {
      throw new ProxyFailureError("INVALID_REQUEST");
    }
    // A valid value has one byte per character.
    if (value.length > MAX_HEADER_VALUE_BYTES) {
      throw new ProxyFailureError("INVALID_REQUEST");
    }
    total += name.length + value.length;
  }

  if (
    headers.length > MAX_FORWARDED_HEADERS ||
    total > MAX_HEADERS_TOTAL_BYTES
  ) {
    throw new ProxyFailureError("INVALID_REQUEST");
  }
}

/** Fetch sends a repeated header as one line; the proxy does the same. */
function combineRepeated(headers: HeaderList): HeaderList {
  const combined = new Map<string, [name: string, value: string]>();
  for (const [name, value] of headers) {
    const key = name.toLowerCase();
    const existing = combined.get(key);
    if (existing) {
      existing[1] += (key === "cookie" ? "; " : ", ") + value;
    } else {
      combined.set(key, [name, value]);
    }
  }
  return [...combined.values()];
}
