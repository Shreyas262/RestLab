import { base64ToBytes, bytesToBase64 } from "../response/base64";
import { isValidHeaderName, isValidHeaderValue } from "./header-rules";
import type {
  ApiKeyPlacement,
  AuthType,
  KeyValueRow,
  RequestAuth,
  RequestConfig,
} from "./schema";
import { checkUrl } from "./url-rules";

/** The header or query parameter that an authentication setting stands for. */
export interface Credential {
  placement: ApiKeyPlacement;
  name: string;
  value: string;
}

/** The settings a type starts with. Nothing is carried over, so no secret stays behind unseen (ADR-048). */
export function emptyAuth(type: AuthType): RequestAuth {
  switch (type) {
    case "none":
      return { type };
    case "bearer":
      return { type, token: "" };
    case "basic":
      return { type, username: "", password: "" };
    case "apiKey":
      return { type, placement: "header", name: "", value: "" };
  }
}

/** Spaces around a pasted token or key are dropped. In a user name or password they count. */
export function credentialOf(auth: RequestAuth): Credential | null {
  switch (auth.type) {
    case "none":
      return null;
    case "bearer":
      return authorization(`Bearer ${auth.token.trim()}`);
    case "basic": {
      const bytes = new TextEncoder().encode(
        `${auth.username}:${auth.password}`,
      );
      return authorization(`Basic ${bytesToBase64(bytes)}`);
    }
    case "apiKey":
      return {
        placement: auth.placement,
        name: auth.name.trim(),
        value: auth.value.trim(),
      };
  }
}

function authorization(value: string): Credential {
  return { placement: "header", name: "Authorization", value };
}

type CredentialTarget = Pick<RequestConfig, "url" | "params" | "headers">;

/** The user's own header or parameter wins, as with `Content-Type` (ADR-048). */
export function isSetByHand(
  credential: Credential,
  { url, params, headers }: CredentialTarget,
): boolean {
  if (credential.placement === "header") {
    const name = credential.name.toLowerCase();
    return headers.some(
      (row) => row.enabled && row.key.trim().toLowerCase() === name,
    );
  }
  return (
    params.some((row) => row.enabled && row.key === credential.name) ||
    (checkUrl(url) === null && new URL(url).searchParams.has(credential.name))
  );
}

/** What authentication adds to the request, or null when it adds nothing. */
export function credentialToSend(
  request: CredentialTarget & Pick<RequestConfig, "auth">,
): Credential | null {
  const credential = credentialOf(request.auth);
  return credential === null || isSetByHand(credential, request)
    ? null
    : credential;
}

/** The parameters with the credential added, when it belongs in the URL. */
export function withCredentialParam(
  params: readonly KeyValueRow[],
  credential: Credential | null,
): readonly KeyValueRow[] {
  return credential?.placement === "query"
    ? [
        ...params,
        { key: credential.name, value: credential.value, enabled: true },
      ]
    : params;
}

export type AuthField = "token" | "username" | "password" | "name" | "value";

export interface AuthProblem {
  field: AuthField;
  /** Never holds what was entered, because that may be a secret. */
  message: string;
}

const PRINTABLE_ASCII = /^[\x21-\x7e]+$/;

/** Problems with the settings, in the order of their fields. */
export function checkAuth(auth: RequestAuth): AuthProblem[] {
  switch (auth.type) {
    case "none":
      return [];
    case "bearer": {
      const message = checkToken(auth.token.trim());
      return message === null ? [] : [{ field: "token", message }];
    }
    case "basic":
      if (auth.username === "" && auth.password === "") {
        return [
          { field: "username", message: "Enter a user name or a password." },
        ];
      }
      // RFC 7617 §2: the first colon ends the user name.
      return auth.username.includes(":")
        ? [{ field: "username", message: "A user name can't have a colon." }]
        : [];
    case "apiKey":
      return checkApiKey(auth);
  }
}

function checkToken(token: string): string | null {
  if (token === "") return "Enter a token.";
  if (/\s/.test(token)) {
    return 'A token can\'t have spaces. Enter it without the word "Bearer".';
  }
  return PRINTABLE_ASCII.test(token)
    ? null
    : "A token can only have plain letters, digits, and symbols.";
}

function checkApiKey({
  placement,
  name,
  value,
}: Extract<RequestAuth, { type: "apiKey" }>): AuthProblem[] {
  const problems: AuthProblem[] = [];
  const inHeader = placement === "header";

  if (name.trim() === "") {
    problems.push({
      field: "name",
      message: `Enter the name of the ${inHeader ? "header" : "parameter"}.`,
    });
  } else if (inHeader && !isValidHeaderName(name.trim())) {
    problems.push({
      field: "name",
      message: "This is not a valid header name.",
    });
  }

  if (value.trim() === "") {
    problems.push({ field: "value", message: "Enter the key." });
  } else if (inHeader && !isValidHeaderValue(value.trim())) {
    problems.push({
      field: "value",
      message:
        "A key in a header can't have line breaks, null characters, or characters outside Latin-1, such as emoji.",
    });
  }
  return problems;
}

/**
 * The settings that send exactly this `Authorization` value, or null when none
 * do, for example with another scheme.
 */
export function authFromHeader(value: string): RequestAuth | null {
  const auth = parseAuthorization(value);
  return auth !== null &&
    checkAuth(auth).length === 0 &&
    credentialOf(auth)?.value === value
    ? auth
    : null;
}

function parseAuthorization(value: string): RequestAuth | null {
  const space = value.indexOf(" ");
  const scheme = value.slice(0, space);
  const credentials = value.slice(space + 1);
  if (scheme === "Bearer") return { type: "bearer", token: credentials };
  if (scheme !== "Basic") return null;

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(
      base64ToBytes(credentials),
    );
  } catch {
    return null;
  }
  const colon = text.indexOf(":");
  // A text field would drop line breaks, and the credentials would change without a word.
  if (colon === -1 || /[\0-\x1f\x7f]/.test(text)) return null;
  return {
    type: "basic",
    username: text.slice(0, colon),
    password: text.slice(colon + 1),
  };
}
