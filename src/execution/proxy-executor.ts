import type { FailureCode } from "@/domain/errors/failure-codes";
import type { NormalizedResponse } from "@/domain/response/model";
import { parseJson } from "@/domain/response/parse";
import { proxyEnvelopeSchema } from "./contract/envelope";
import type { Executor } from "./contract/executor";
import {
  failureResult,
  responseResult,
  type ExecutionResult,
} from "./contract/result";
import { PROXY_CALL_TIMEOUT_MS } from "./limits";

const ENDPOINT = "/api/execute";

/**
 * Sends the request through the backend proxy (API_INTEGRATION.md §6).
 * Cancellation and the timeout are combined by hand for the same reason as in
 * the browser executor.
 */
export const executeThroughProxy: Executor = async (request, signal) => {
  if (signal.aborted) return failureResult("CANCELLED", "proxy");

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
    let text: string;
    try {
      const reply = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        cache: "no-store",
        signal: controller.signal,
      });
      text = await reply.text();
    } catch {
      return failureResult(interruption(), "proxy");
    }
    return readReply(text);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onCancel);
  }
};

/** The HTTP status is not needed: the envelope holds the outcome, and a reply without one is not from the proxy. */
function readReply(text: string): ExecutionResult {
  const json = parseJson(text);
  const envelope = proxyEnvelopeSchema.safeParse(json.ok ? json.value : null);
  if (!envelope.success) return failureResult("INTERNAL_ERROR", "proxy");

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
