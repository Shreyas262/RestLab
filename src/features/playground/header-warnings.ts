import { findForbiddenHeaders } from "@/domain/request/forbidden-headers";
import { findStrippedHeaders } from "@/domain/request/proxy-headers";
import type { ExecutionStrategy, KeyValueRow } from "@/domain/request/schema";

/** Why a header row will not be sent with the selected strategy, by row index. */
export function headerWarnings(
  headers: readonly KeyValueRow[],
  strategy: ExecutionStrategy,
): ReadonlyMap<number, string> {
  return new Map(
    strategy === "browser"
      ? findForbiddenHeaders(headers).map(({ index, name }) => [
          index,
          `Browsers don't let web pages set "${name}". It won't be sent in browser-direct mode.`,
        ])
      : findStrippedHeaders(headers).map(({ index, name }) => [
          index,
          `The proxy doesn't forward "${name}". It won't be sent in backend proxy mode.`,
        ]),
  );
}
