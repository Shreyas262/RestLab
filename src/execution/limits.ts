import { parseContentType } from "@/domain/response/content-type";

/** OD-3: shared by both strategies (API_INTEGRATION.md §3, §4.4). */
export const REQUEST_TIMEOUT_MS = 15_000;

/**
 * How long the browser waits for `/api/execute`. The proxy applies
 * `REQUEST_TIMEOUT_MS` to the upstream call itself; the rest is for delivering
 * the reply, so a slow download does not hide the proxy's own answer.
 */
export const PROXY_CALL_TIMEOUT_MS = 2 * REQUEST_TIMEOUT_MS;

export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

/**
 * Higher limits for PDF and ZIP files, browser-direct only. The proxy would have to
 * hold each file in memory several times, for up to ten calls at once (ADR-046).
 */
export const LARGE_FILE_MAX_BYTES = 25 * 1024 * 1024;
export const LARGE_FILE_TIMEOUT_MS = 30_000;

const LARGE_FILE_TYPES: ReadonlySet<string> = new Set([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
]);

export function isLargeFileType(contentType: string | null): boolean {
  return LARGE_FILE_TYPES.has(parseContentType(contentType)?.essence ?? "");
}
