import type { KeyValueRow } from "./schema";

/** The proxy puts this on every upstream request and refuses calls that have it, so it cannot call itself (ADR-036). */
export const PROXY_MARKER_HEADER = "RestLab-Proxy";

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
  PROXY_MARKER_HEADER.toLowerCase(),
]);

/**
 * Tells which of these headers the proxy drops (API_INTEGRATION.md §6.5). It
 * needs the whole list, because `Connection` can name further headers to drop.
 */
export function proxyHeaderFilter(
  headers: readonly (readonly [name: string, value: string])[],
): (name: string) => boolean {
  const namedInConnection = new Set(
    headers
      .filter(([name]) => name.toLowerCase() === "connection")
      .flatMap(([, value]) => value.split(","))
      .map((name) => name.trim().toLowerCase()),
  );

  return (name) => {
    const key = name.toLowerCase();
    return STRIPPED_HEADERS.has(key) || namedInConnection.has(key);
  };
}

export interface StrippedHeaderWarning {
  index: number;
  name: string;
}

/** Enabled header rows the proxy will not forward. A warning, not a validation error. */
export function findStrippedHeaders(
  rows: readonly KeyValueRow[],
): StrippedHeaderWarning[] {
  const sent = rows.flatMap((row, index) => {
    const name = row.key.trim();
    return row.enabled && name !== ""
      ? [{ index, name, value: row.value }]
      : [];
  });
  const isStripped = proxyHeaderFilter(
    sent.map(({ name, value }) => [name, value] as const),
  );

  return sent
    .filter(({ name }) => isStripped(name))
    .map(({ index, name }) => ({ index, name }));
}
