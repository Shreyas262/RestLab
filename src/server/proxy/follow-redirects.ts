import "server-only";
import { checkDestination } from "./destination";
import { ProxyFailureError } from "./failure";
import type { HeaderList } from "./header-policy";
import { MAX_REDIRECTS } from "./limits";
import type { SendHop, UpstreamRequest, UpstreamResponse } from "./transport";

const REDIRECT_STATUSES: ReadonlySet<number> = new Set([
  301, 302, 303, 307, 308,
]);

const BODY_HEADERS: ReadonlySet<string> = new Set([
  "content-encoding",
  "content-language",
  "content-location",
  "content-type",
]);

const CREDENTIAL_HEADERS: ReadonlySet<string> = new Set([
  "authorization",
  "cookie",
  "proxy-authorization",
]);

/**
 * Sends the request and follows redirects as Fetch does, checking every
 * destination first. `credentialHeader` is the header the user chose for an API
 * key. Like `Authorization`, it does not go to another origin (ADR-048).
 */
export async function followRedirects(
  initial: UpstreamRequest,
  send: SendHop,
  signal: AbortSignal,
  credentialHeader: string | null = null,
): Promise<UpstreamResponse> {
  const credentialHeaders = new Set(CREDENTIAL_HEADERS);
  if (credentialHeader !== null) {
    credentialHeaders.add(credentialHeader.toLowerCase());
  }
  let hop = initial;

  for (let redirects = 0; ; redirects += 1) {
    checkDestination(hop.url);
    const response = await send(hop, signal);

    const target = redirectTarget(response, hop.url);
    if (target === null) return response;

    response.discard();
    if (redirects === MAX_REDIRECTS) {
      throw new ProxyFailureError("TOO_MANY_REDIRECTS");
    }
    hop = nextHop(hop, response.status, target, credentialHeaders);
  }
}

/** Null when the response is final, which includes a redirect without a usable `Location`. */
function redirectTarget(response: UpstreamResponse, current: URL): URL | null {
  if (!REDIRECT_STATUSES.has(response.status)) return null;

  const location = response.headers.find(([name]) => name === "location")?.[1];
  if (location === undefined) return null;

  try {
    return new URL(encodeRawBytes(location), current);
  } catch {
    return null;
  }
}

/**
 * Node reads header bytes as Latin-1 characters. Encoding each one gives the URL
 * parser the bytes the server sent, usually UTF-8, instead of those characters.
 */
function encodeRawBytes(location: string): string {
  return location.replace(
    /[\u0080-\u00ff]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function nextHop(
  hop: UpstreamRequest,
  status: number,
  target: URL,
  credentialHeaders: ReadonlySet<string>,
): UpstreamRequest {
  const next = { ...hop, url: target };

  const becomesGet =
    (status === 303 && hop.method !== "GET") ||
    ((status === 301 || status === 302) && hop.method === "POST");
  if (becomesGet) {
    next.method = "GET";
    next.body = null;
    next.headers = without(next.headers, BODY_HEADERS);
  }

  if (target.origin !== hop.url.origin) {
    next.headers = without(next.headers, credentialHeaders);
  }
  return next;
}

function without(headers: HeaderList, names: ReadonlySet<string>): HeaderList {
  return headers.filter(([name]) => !names.has(name.toLowerCase()));
}
