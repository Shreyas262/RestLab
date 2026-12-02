import "server-only";

// ADR-031. The timeout and the response size limit are shared with the browser
// executor and live in `execution/limits`.

export const MAX_REDIRECTS = 5;

export const ALLOWED_PORTS: ReadonlySet<number> = new Set([80, 443]);

export const MAX_INCOMING_BODY_BYTES = 1024 * 1024;

/** Characters of the final URL, which is ASCII once serialized. */
export const MAX_URL_LENGTH = 8 * 1024;

export const MAX_FORWARDED_HEADERS = 50;
export const MAX_HEADER_VALUE_BYTES = 8 * 1024;
/** Names and values of all forwarded headers together. */
export const MAX_HEADERS_TOTAL_BYTES = 16 * 1024;

// ADR-037. For all visitors together, in one server instance.
export const MAX_CALLS_PER_MINUTE = 60;
/** Each call can hold a response of several megabytes in memory. */
export const MAX_CONCURRENT_CALLS = 10;
