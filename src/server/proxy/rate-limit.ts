import "server-only";
import { MAX_CALLS_PER_MINUTE, MAX_CONCURRENT_CALLS } from "./limits";

const MINUTE_MS = 60_000;

export interface RateLimiter {
  /** Returns a function to call once when the call is over, or null when the limit is reached. */
  start: () => (() => void) | null;
}

/**
 * One limit for all visitors together, so it needs no IP address, which could
 * be faked. It counts in memory, so each server instance has its own (ADR-037).
 */
export function createRateLimiter({
  perMinute = MAX_CALLS_PER_MINUTE,
  concurrent = MAX_CONCURRENT_CALLS,
  now = () => performance.now(),
}: {
  perMinute?: number;
  concurrent?: number;
  now?: () => number;
} = {}): RateLimiter {
  let windowStart = -Infinity;
  let started = 0;
  let running = 0;

  return {
    start() {
      const time = now();
      if (time - windowStart >= MINUTE_MS) {
        windowStart = time;
        started = 0;
      }
      if (started >= perMinute || running >= concurrent) return null;

      started += 1;
      running += 1;
      return () => {
        running -= 1;
      };
    },
  };
}
