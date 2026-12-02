import "server-only";
import { createFailure } from "@/domain/errors/failure-codes";
import { prepareRequest } from "@/domain/request/prepare-request";
import type { RequestConfig } from "@/domain/request/schema";
import { normalizeResponse } from "@/domain/response/normalize-response";
import type { ProxyEnvelope } from "@/execution/contract/envelope";
import { REQUEST_TIMEOUT_MS } from "@/execution/limits";
import { failureFromAbort, ProxyFailureError } from "./failure";
import { followRedirects } from "./follow-redirects";
import { buildForwardHeaders } from "./header-policy";
import { MAX_URL_LENGTH } from "./limits";
import { createTransport, type SendHop } from "./transport";

/**
 * Runs a validated request from the server. Never rejects. `signal` aborts when
 * the caller goes away; the timeout covers DNS, every redirect, and the body.
 */
export async function executeProxy(
  request: RequestConfig,
  signal: AbortSignal,
  send: SendHop = createTransport(),
): Promise<ProxyEnvelope> {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(new ProxyFailureError("TIMEOUT")),
    REQUEST_TIMEOUT_MS,
  );
  const combined = AbortSignal.any([signal, controller.signal]);

  try {
    if (combined.aborted) throw failureFromAbort(combined);

    const prepared = prepareRequest(request);
    if (prepared.url.length > MAX_URL_LENGTH) {
      throw new ProxyFailureError("INVALID_REQUEST");
    }
    const headers = buildForwardHeaders(prepared.headers);

    const startedAt = performance.now();
    const response = await followRedirects(
      {
        url: new URL(prepared.url),
        method: prepared.method,
        headers,
        body: prepared.body,
      },
      send,
      combined,
    );
    const bytes = await response.readBody();
    const durationMs = performance.now() - startedAt;

    return {
      ok: true,
      response: normalizeResponse({
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        bytes,
        durationMs,
        strategy: "proxy",
      }),
    };
  } catch (error) {
    return { ok: false, error: createFailure(codeOf(error, combined)) };
  } finally {
    clearTimeout(timer);
  }
}

function codeOf(error: unknown, signal: AbortSignal) {
  if (error instanceof ProxyFailureError) return error.code;
  return signal.aborted ? failureFromAbort(signal).code : "INTERNAL_ERROR";
}
