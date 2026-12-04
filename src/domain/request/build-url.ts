import type { KeyValueRow } from "./schema";
import { checkUrl } from "./url-rules";

/**
 * Half of a surrogate pair has no encoding and makes `encodeURIComponent` throw.
 * It becomes U+FFFD, as it does in `URL`. With the `u` flag the pattern skips whole pairs.
 */
export function encodeQueryText(text: string): string {
  return encodeURIComponent(text.replace(/\p{Surrogate}/gu, "\ufffd"));
}

/**
 * Appends enabled, non-empty-key parameter rows to the URL's existing query string.
 * Returns null when the URL itself is not acceptable, so the editor preview can show nothing.
 */
export function buildFinalUrl(
  url: string,
  params: readonly KeyValueRow[],
): string | null {
  if (checkUrl(url) !== null) return null;

  const target = new URL(url);
  // encodeURIComponent rather than URLSearchParams, so spaces become %20 instead of +.
  const added = params
    .filter((row) => row.enabled && row.key !== "")
    .map((row) => `${encodeQueryText(row.key)}=${encodeQueryText(row.value)}`);

  if (added.length > 0) {
    const existing = target.search.slice(1);
    target.search = [existing, ...added].filter(Boolean).join("&");
  }
  return target.href;
}
