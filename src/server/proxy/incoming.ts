import "server-only";
import {
  createFailure,
  type Failure,
  type FailureCode,
} from "@/domain/errors/failure-codes";
import { PROXY_MARKER_HEADER } from "@/domain/request/proxy-headers";
import type { RequestConfig } from "@/domain/request/schema";
import { validateRequest } from "@/domain/request/validate";
import { parseContentType } from "@/domain/response/content-type";
import {
  PROXY_FAILURE_STATUS,
  PROXY_UNSUPPORTED_MEDIA_TYPE_STATUS,
} from "@/execution/contract/envelope";
import { isProxyAvailable } from "@/execution/proxy-availability";
import { MAX_INCOMING_BODY_BYTES } from "./limits";

export type IncomingResult =
  | { ok: true; request: RequestConfig }
  | { ok: false; failure: Failure; status: number };

/** The checks on a call to the proxy itself, in the order of API_INTEGRATION.md §6.3. */
export async function readIncomingRequest(
  incoming: Request,
): Promise<IncomingResult> {
  if (!isProxyAvailable()) return reject("PROXY_UNAVAILABLE");

  const contentType = parseContentType(incoming.headers.get("content-type"));
  if (contentType?.essence !== "application/json") {
    return reject("INVALID_REQUEST", PROXY_UNSUPPORTED_MEDIA_TYPE_STATUS);
  }

  if (
    incoming.headers.has(PROXY_MARKER_HEADER) ||
    !isSameOrigin(incoming.headers)
  ) {
    return reject("FORBIDDEN_ORIGIN");
  }

  const text = await readLimitedText(incoming);
  if (text === null) return reject("INVALID_REQUEST");

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return reject("INVALID_REQUEST");
  }

  const validated = validateRequest(json);
  return validated.ok ? validated : reject("INVALID_REQUEST");
}

function reject(
  code: FailureCode,
  status: number = PROXY_FAILURE_STATUS[code],
): IncomingResult {
  return { ok: false, failure: createFailure(code), status };
}

/** Callers outside a browser send neither header and pass; this only stops other websites. */
function isSameOrigin(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;

  const origin = headers.get("origin");
  if (origin === null) return true;

  const host = headers.get("host");
  if (host === null) return false;
  try {
    const { origin: caller, protocol } = new URL(origin);
    // The scheme is taken from `Origin`, because TLS may end before this server.
    return new URL(`${protocol}//${host}`).origin === caller;
  } catch {
    return false;
  }
}

/** Null when the body is too large, is not UTF-8, or cannot be read. */
async function readLimitedText(incoming: Request): Promise<string | null> {
  if (
    Number(incoming.headers.get("content-length")) > MAX_INCOMING_BODY_BYTES
  ) {
    return null;
  }
  if (incoming.body === null) return null;

  const reader = incoming.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();

      // Counted here because the declared length may be missing or wrong.
      total += value.byteLength;
      if (total > MAX_INCOMING_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}
