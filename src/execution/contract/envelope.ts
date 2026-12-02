import { z } from "zod";
import {
  FAILURE_CODES,
  type Failure,
  type FailureCode,
} from "@/domain/errors/failure-codes";
import { PROCESSING_ERROR_CODES } from "@/domain/errors/processing-errors";
import { BODY_CLASSES, type NormalizedResponse } from "@/domain/response/model";

/**
 * Body of every `/api/execute` reply (ADR-009, API_INTEGRATION.md §6.2).
 * `parsedBody` is never sent; the client derives it from `rawBody`.
 */
export type ProxyEnvelope =
  { ok: true; response: NormalizedResponse } | { ok: false; error: Failure };

export type ProxySuccessEnvelope = Extract<ProxyEnvelope, { ok: true }>;
export type ProxyFailureEnvelope = Extract<ProxyEnvelope, { ok: false }>;

/** Checks a reply in the client, because a platform or network device may answer instead of the proxy. */
export const proxyEnvelopeSchema: z.ZodType<ProxyEnvelope> =
  z.discriminatedUnion("ok", [
    z.object({
      ok: z.literal(true),
      response: z.object({
        status: z.number(),
        statusText: z.string(),
        headers: z.array(z.object({ name: z.string(), value: z.string() })),
        durationMs: z.number(),
        sizeBytes: z.number(),
        contentType: z.string().nullable(),
        bodyClass: z.enum(BODY_CLASSES),
        rawBody: z.string().optional(),
        imageBase64: z.string().optional(),
        processingError: z
          .object({ code: z.enum(PROCESSING_ERROR_CODES), message: z.string() })
          .optional(),
        strategy: z.literal("proxy"),
      }),
    }),
    z.object({
      ok: z.literal(false),
      error: z.object({ code: z.enum(FAILURE_CODES), message: z.string() }),
    }),
  ]);

/** Upstream 4xx and 5xx still travel in a success envelope with this status. */
export const PROXY_SUCCESS_STATUS = 200;

/**
 * `NETWORK_ERROR` and `CANCELLED` describe the client's side and map to 500. The
 * proxy produces `CANCELLED` only when the caller has gone, so nobody receives it.
 */
export const PROXY_FAILURE_STATUS: Readonly<Record<FailureCode, number>> = {
  INVALID_REQUEST: 400,
  FORBIDDEN_ORIGIN: 403,
  DESTINATION_BLOCKED: 403,
  TIMEOUT: 504,
  UPSTREAM_UNREACHABLE: 502,
  RESPONSE_TOO_LARGE: 502,
  TOO_MANY_REDIRECTS: 502,
  INTERNAL_ERROR: 500,
  NETWORK_ERROR: 500,
  CANCELLED: 500,
};

/** 415 is used instead of the default 400 for a wrong `Content-Type` (API_INTEGRATION.md §6.3). */
export const PROXY_UNSUPPORTED_MEDIA_TYPE_STATUS = 415;
