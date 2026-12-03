import type { FailureCode } from "@/domain/errors/failure-codes";
import type { NormalizedResponse } from "@/domain/response/model";
import { parseJson } from "@/domain/response/parse";
import { PROXY_FAILURE_STATUS, proxyEnvelopeSchema } from "./contract/envelope";
import type { Executor } from "./contract/executor";
import {
  failureResult,
  responseResult,
  type ExecutionResult,
} from "./contract/result";
import { PROXY_CALL_TIMEOUT_MS } from "./limits";
import { isProxyAvailable } from "./proxy-availability";

const ENDPOINT = "/api/execute";

/**
 * Sends the request through the backend proxy (API_INTEGRATION.md §6).
 * Cancellation and the timeout are combined by hand for the same reason as in
 * the browser executor.
 */
export const executeThroughProxy: Executor = async (request, signal) => {
  if (signal.aborted) return failureResult("CANCELLED", "proxy");
  // The endpoint would refuse too, but the request may hold a token that has no reason to leave the browser.
  if (!isProxyAvailable()) return failureResult("PROXY_UNAVAILABLE", "proxy");

  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    if (controller.signal.aborted) return;
    timedOut = true;
    controller.abort();
  }, PROXY_CALL_TIMEOUT_MS);
  const onCancel = () => controller.abort();
  signal.addEventListener("abort", onCancel, { once: true });

  const interruption = (): FailureCode =>
    timedOut
      ? "TIMEOUT"
      : controller.signal.aborted
        ? "CANCELLED"
        : "NETWORK_ERROR";

  try {
    let status: number;
    let text: string;
    try {
      const reply = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        cache: "no-store",
        signal: controller.signal,
      });
      status = reply.status;
      text = await reply.text();
    } catch {
      return failureResult(interruption(), "proxy");
    }
    return readReply(text, status);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onCancel);
  }
};

/**
 * The envelope holds the outcome. A reply without one is not from the proxy, and
 * its status only tells whether the hosting platform's own rate limit answered.
 */
function readReply(text: string, status: number): ExecutionResult {
  const json = parseJson(text);
  const envelope = proxyEnvelopeSchema.safeParse(json.ok ? json.value : null);
  if (!envelope.success) {
    return failureResult(
      status === PROXY_FAILURE_STATUS.RATE_LIMITED
        ? "RATE_LIMITED"
        : "INTERNAL_ERROR",
      "proxy",
    );
  }

  return envelope.data.ok
    ? responseResult(withParsedBody(envelope.data.response))
    : failureResult(envelope.data.error.code, "proxy");
}

function withParsedBody(response: NormalizedResponse): NormalizedResponse {
  if (response.bodyClass !== "json" || response.rawBody === undefined) {
    return response;
  }
  const parsed = parseJson(response.rawBody);
  return parsed.ok ? { ...response, parsedBody: parsed.value } : response;
}
