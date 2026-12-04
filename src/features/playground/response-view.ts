import type { ExecutionStrategy } from "@/domain/request/schema";
import { parseContentType } from "@/domain/response/content-type";
import {
  FORMAT_LIMIT_BYTES,
  isWithinFormatLimit,
} from "@/domain/response/display";
import {
  formatJson,
  tokensToText,
  type JsonToken,
} from "@/domain/response/json-tokens";
import type { NormalizedResponse } from "@/domain/response/model";
import type { FailureResult } from "@/execution/contract/result";
import { LARGE_FILE_MAX_BYTES, MAX_RESPONSE_BYTES } from "@/execution/limits";
import { isProxyAvailable } from "@/execution/proxy-availability";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} ${bytes === 1 ? "byte" : "bytes"}`;
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${roundSize(kilobytes)} KB`;
  return `${roundSize(kilobytes / 1024)} MB`;
}

function roundSize(value: number): string {
  return value < 10
    ? value.toFixed(1).replace(/\.0$/, "")
    : String(Math.round(value));
}

export function formatDuration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

export function statusLabel(response: NormalizedResponse): string {
  return [response.status, response.statusText].filter(Boolean).join(" ");
}

export function describeOutcome(response: NormalizedResponse): string {
  if (response.status >= 400) return "HTTP error";
  if (response.status >= 300) return "Redirect";
  if (response.status >= 200) return "Success";
  return "Response received";
}

export type StatusTone =
  "success" | "redirect" | "clientError" | "serverError" | "other";

/** Which color and icon go with a status. The words come from `describeOutcome`. */
export function statusTone(status: number): StatusTone {
  if (status >= 500) return "serverError";
  if (status >= 400) return "clientError";
  if (status >= 300) return "redirect";
  if (status >= 200) return "success";
  return "other";
}

export const STRATEGY_LABELS: Readonly<Record<ExecutionStrategy, string>> = {
  browser: "Browser-direct",
  proxy: "Backend proxy",
};

/**
 * What the user can try after a failure that depends on the strategy. It reads
 * the strategy that ran, not the one selected now, and only ever suggests (ADR-005).
 */
export function failureHint({
  failure,
  strategy,
}: FailureResult): string | null {
  if (failure.code === "NETWORK_ERROR") {
    if (strategy === "proxy") {
      return "The RestLab server didn't answer. Check your connection and try again.";
    }
    const suggestion = isProxyAvailable()
      ? "If the API is public, sending from Backend proxy might help."
      : "If CORS is the cause, Backend proxy might help, but it only works when you run RestLab yourself.";
    return `The server may be unreachable, or the API may not allow requests from web pages (CORS). The browser doesn't say which. ${suggestion}`;
  }
  if (failure.code === "PROXY_UNAVAILABLE") {
    return "Send from Browser-direct, or run RestLab yourself to use the proxy.";
  }
  if (failure.code === "DESTINATION_BLOCKED" && strategy === "proxy") {
    return "The proxy only reaches public addresses on ports 80 and 443. To call an API on localhost, a private network, or another port, send from Browser-direct.";
  }
  if (failure.code === "RESPONSE_TOO_LARGE") {
    const limit = formatBytes(MAX_RESPONSE_BYTES);
    const largeFileLimit = formatBytes(LARGE_FILE_MAX_BYTES);
    return strategy === "proxy"
      ? `The proxy reads up to ${limit}. For a PDF or ZIP file, Browser-direct reads up to ${largeFileLimit}, if the API allows requests from web pages.`
      : `RestLab reads up to ${limit}, or ${largeFileLimit} for a PDF or ZIP file.`;
  }
  if (failure.code === "RATE_LIMITED") {
    return "All visitors share the proxy's limit. Wait a minute and try again, or send from Browser-direct.";
  }
  return null;
}

export type BodyView =
  | { kind: "json"; tokens: JsonToken[]; text: string }
  | { kind: "text"; text: string; note?: string }
  | { kind: "image"; base64: string; mimeType: string }
  | { kind: "binary" }
  | { kind: "empty" }
  | { kind: "unreadable"; message: string };

export const OVER_LIMIT_NOTE = `This JSON body is larger than ${FORMAT_LIMIT_BYTES / 1024} KB, so it is shown as plain text without formatting or highlighting.`;

export const TOO_NESTED_NOTE =
  "This JSON body is nested too deeply to format, so it is shown as plain text without formatting or highlighting.";

/** Decides how the Body tab shows a response, so the component only renders (ADR-023, ADR-024, ADR-025). */
export function bodyView(response: NormalizedResponse): BodyView {
  switch (response.bodyClass) {
    case "empty":
      return { kind: "empty" };
    case "binary":
      return { kind: "binary" };
    case "image":
      return response.bodyBase64 === undefined
        ? { kind: "binary" }
        : {
            kind: "image",
            base64: response.bodyBase64,
            mimeType: parseContentType(response.contentType)?.essence ?? "",
          };
    case "json":
    case "text":
      return textualBodyView(response);
  }
}

function textualBodyView(response: NormalizedResponse): BodyView {
  const raw = response.rawBody;
  if (raw === undefined) {
    return {
      kind: "unreadable",
      message:
        response.processingError?.message ??
        "The response body could not be read as text.",
    };
  }

  if (response.processingError) {
    return { kind: "text", text: raw, note: response.processingError.message };
  }

  if (response.bodyClass === "json") {
    if (!isWithinFormatLimit(response.sizeBytes)) {
      return { kind: "text", text: raw, note: OVER_LIMIT_NOTE };
    }
    const tokens = formatJson(raw);
    // The body has been parsed, so only its nesting can stop it from being formatted.
    return tokens
      ? { kind: "json", tokens, text: tokensToText(tokens) }
      : { kind: "text", text: raw, note: TOO_NESTED_NOTE };
  }

  return { kind: "text", text: raw };
}

/**
 * The normalized response as the Overview tab shows it. `parsedBody` is left out:
 * it duplicates `rawBody`, and stringifying it would lose digits (ADR-025).
 * Base64 data is replaced by a short placeholder so megabytes of it never reach the page.
 */
export function overviewValue(
  response: NormalizedResponse,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(response)
      .filter(([key]) => key !== "parsedBody")
      .map(([key, value]) =>
        key === "bodyBase64" && typeof value === "string"
          ? [
              key,
              `<${formatBytes(value.length)} of base64 data, see the Body tab>`,
            ]
          : [key, value],
      ),
  );
}
