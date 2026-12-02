import "server-only";
import { createFailure } from "@/domain/errors/failure-codes";
import {
  PROXY_FAILURE_STATUS,
  PROXY_SUCCESS_STATUS,
  type ProxyEnvelope,
} from "@/execution/contract/envelope";
import { executeProxy } from "./execute-proxy";
import { readIncomingRequest } from "./incoming";
import { logProxyCall, type LogProxyCall, type ProxyLogEntry } from "./log";
import { createRateLimiter, type RateLimiter } from "./rate-limit";
import type { SendHop } from "./transport";

const sharedLimiter = createRateLimiter();

interface HandlerDeps {
  send?: SendHop;
  log?: LogProxyCall;
  limiter?: RateLimiter;
}

/** Answers a call to `POST /api/execute` with an envelope (ADR-009). */
export async function handleExecute(
  incoming: Request,
  { send, log = logProxyCall, limiter = sharedLimiter }: HandlerDeps = {},
): Promise<Response> {
  const entry: ProxyLogEntry = { outcome: "INTERNAL_ERROR" };
  let reply: Response;

  try {
    const checked = await readIncomingRequest(incoming);
    if (checked.ok) {
      entry.host = new URL(checked.request.url).hostname;
      const finish = limiter.start();
      try {
        const envelope: ProxyEnvelope = finish
          ? await executeProxy(checked.request, incoming.signal, send)
          : { ok: false, error: createFailure("RATE_LIMITED") };
        reply = toReply(envelope);
        entry.outcome = envelope.ok ? "OK" : envelope.error.code;
      } finally {
        finish?.();
      }
    } else {
      reply = toReply({ ok: false, error: checked.failure }, checked.status);
      entry.outcome = checked.failure.code;
    }
  } catch {
    // The error is not logged, because its message could hold request data.
    reply = toReply({ ok: false, error: createFailure("INTERNAL_ERROR") });
  }

  log(entry);
  return reply;
}

function toReply(
  envelope: ProxyEnvelope,
  status = envelope.ok
    ? PROXY_SUCCESS_STATUS
    : PROXY_FAILURE_STATUS[envelope.error.code],
): Response {
  return Response.json(withoutParsedBody(envelope), {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * The client derives `parsedBody` from `rawBody`. Sending it would double the
 * reply, and `JSON.stringify` overflows the stack on nesting that `JSON.parse`
 * accepts, which would lose a valid response (ADR-009 note).
 */
function withoutParsedBody(envelope: ProxyEnvelope): ProxyEnvelope {
  return envelope.ok
    ? { ok: true, response: { ...envelope.response, parsedBody: undefined } }
    : envelope;
}
