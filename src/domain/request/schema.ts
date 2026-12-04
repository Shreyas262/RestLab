import { z } from "zod";
import { checkAuth } from "./auth";
import { isValidHeaderName, isValidHeaderValue } from "./header-rules";
import { sendsBody } from "./body-rules";
import { checkJsonBody } from "./json-body";
import { checkUrl } from "./url-rules";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export const BODY_TYPES = ["none", "json", "text"] as const;
export const AUTH_TYPES = ["none", "bearer", "basic", "apiKey"] as const;
export const API_KEY_PLACEMENTS = ["header", "query"] as const;
export const EXECUTION_STRATEGIES = ["browser", "proxy"] as const;

export const keyValueRowSchema = z.object({
  key: z.string(),
  value: z.string(),
  enabled: z.boolean(),
});

export const requestBodySchema = z.object({
  type: z.enum(BODY_TYPES),
  content: z.string(),
});

/** Each type has only its own fields, so a request never holds a credential it does not use (ADR-048). */
export const requestAuthSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }),
  z.object({ type: z.literal("bearer"), token: z.string() }),
  z.object({
    type: z.literal("basic"),
    username: z.string(),
    password: z.string(),
  }),
  z.object({
    type: z.literal("apiKey"),
    placement: z.enum(API_KEY_PLACEMENTS),
    name: z.string(),
    value: z.string(),
  }),
]);

/** The request structure without the field rules. Saved templates use it (ADR-026). */
export const requestShape = z.object({
  url: z.string(),
  method: z.enum(HTTP_METHODS),
  params: z.array(keyValueRowSchema),
  auth: requestAuthSchema,
  headers: z.array(keyValueRowSchema),
  body: requestBodySchema,
  strategy: z.enum(EXECUTION_STRATEGIES),
});

export const requestSchema = requestShape.superRefine((request, ctx) => {
  const urlProblem = checkUrl(request.url);
  if (urlProblem) {
    ctx.addIssue({ code: "custom", path: ["url"], message: urlProblem });
  }

  for (const { field, message } of checkAuth(request.auth)) {
    ctx.addIssue({ code: "custom", path: ["auth", field], message });
  }

  request.headers.forEach((row, index) => {
    const name = row.key.trim();
    if (!row.enabled || name === "") return;
    if (!isValidHeaderName(name)) {
      ctx.addIssue({
        code: "custom",
        path: ["headers", index, "key"],
        message: `"${name}" is not a valid header name.`,
      });
    }
    if (!isValidHeaderValue(row.value)) {
      ctx.addIssue({
        code: "custom",
        path: ["headers", index, "value"],
        message:
          "Header values cannot contain line breaks, null characters, or characters outside Latin-1, such as emoji.",
      });
    }
  });

  if (sendsBody(request.method, request.body) && request.body.type === "json") {
    const problem = checkJsonBody(request.body.content);
    if (problem !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["body", "content"],
        message: problem,
      });
    }
  }
});

export type HttpMethod = (typeof HTTP_METHODS)[number];
export type BodyType = (typeof BODY_TYPES)[number];
export type AuthType = (typeof AUTH_TYPES)[number];
export type ApiKeyPlacement = (typeof API_KEY_PLACEMENTS)[number];
export type ExecutionStrategy = (typeof EXECUTION_STRATEGIES)[number];
export type KeyValueRow = z.infer<typeof keyValueRowSchema>;
export type RequestAuth = z.infer<typeof requestAuthSchema>;
export type RequestBody = z.infer<typeof requestBodySchema>;
export type RequestConfig = z.infer<typeof requestSchema>;
