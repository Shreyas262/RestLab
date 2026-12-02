import "server-only";
import type { FailureCode } from "@/domain/errors/failure-codes";

/** Carries only a failure code, so no address, hostname, or cause can reach the user. */
export class ProxyFailureError extends Error {
  readonly code: FailureCode;

  constructor(code: FailureCode) {
    super(code);
    this.name = "ProxyFailureError";
    this.code = code;
  }
}

/** An abort is a timeout only when its reason says so; otherwise the caller went away. */
export function failureFromAbort(signal: AbortSignal): ProxyFailureError {
  return signal.reason instanceof ProxyFailureError
    ? signal.reason
    : new ProxyFailureError("CANCELLED");
}
