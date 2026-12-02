import "server-only";
import type { FailureCode } from "@/domain/errors/failure-codes";

/** Everything the proxy may log about a call (API_INTEGRATION.md §6.4). */
export interface ProxyLogEntry {
  outcome: "OK" | FailureCode;
  /** The requested host. Absent when the call was refused before its URL was validated. */
  host?: string;
}

export type LogProxyCall = (entry: ProxyLogEntry) => void;

// The longest name DNS allows. The URL parser accepts longer ones.
const MAX_HOST_LENGTH = 253;

export const logProxyCall: LogProxyCall = ({ outcome, host }) => {
  console.info(
    host === undefined
      ? `[proxy] ${outcome}`
      : `[proxy] ${outcome} host=${host.slice(0, MAX_HOST_LENGTH)}`,
  );
};
