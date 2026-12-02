/** OD-3: shared by both strategies (API_INTEGRATION.md §3, §4.4). */
export const REQUEST_TIMEOUT_MS = 15_000;

/**
 * How long the browser waits for `/api/execute`. The proxy applies
 * `REQUEST_TIMEOUT_MS` to the upstream call itself; the rest is for delivering
 * the reply, so a slow download does not hide the proxy's own answer.
 */
export const PROXY_CALL_TIMEOUT_MS = 2 * REQUEST_TIMEOUT_MS;

export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
