import { bytesToBase64 } from "../../response/base64";
import {
  classifyMediaType,
  parseContentType,
} from "../../response/content-type";
import { authFromHeader } from "../auth";
import { CONTENT_TYPE_FOR_BODY } from "../body-rules";
import { encodeQueryText } from "../build-url";
import { checkJsonBody } from "../json-body";
import {
  HTTP_METHODS,
  type HttpMethod,
  type KeyValueRow,
  type RequestAuth,
  type RequestBody,
  type RequestConfig,
} from "../schema";
import { findLongOption, findShortOption, type UsedOption } from "./options";
import { splitCommand } from "./shell-words";

/** A command does not say where it is sent from, so the strategy stays the user's choice (ADR-005). */
export type ImportedRequest = Omit<RequestConfig, "strategy">;

export type CurlImport =
  | { ok: true; request: ImportedRequest; notes: string[] }
  /** The message never holds a value from the command, because that may be a secret. */
  | { ok: false; message: string };

export function looksLikeCurl(text: string): boolean {
  return /^\s*(?:\$\s+)?curl(?:\.exe)?\s+\S/i.test(text);
}

/** Ends the import with a message for the user. */
class CurlImportError extends Error {}

/** Turns a `curl` command, written for bash or cmd, into a request (ADR-044). */
export function importCurl(text: string): CurlImport {
  const split = splitCommand(text.trim());
  if (!split.ok) return split;

  const { words, variable, hasMore } = split.command;
  // Documentation often shows the prompt too.
  if (words[0] === "$") words.shift();
  if (!/^curl(?:\.exe)?$/i.test(words.shift() ?? "")) {
    return { ok: false, message: "Enter a command that starts with curl." };
  }

  try {
    const { parts, leftOut } = readArguments(words);
    const { request, notes } = buildRequest(parts);
    if (leftOut.size > 0) {
      notes.push(
        `Left out, because RestLab has no such setting: ${[...leftOut].join(", ")}.`,
      );
    }
    if (variable !== null) {
      notes.push(
        `RestLab doesn't fill in shell variables or commands. Replace ${variable} with its value.`,
      );
    }
    if (hasMore) {
      notes.push("Only the first command was read. The rest was left out.");
    }
    return { ok: true, request, notes };
  } catch (error) {
    if (error instanceof CurlImportError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
}

/** What the arguments ask for, before curl's defaults are applied. */
interface CommandParts {
  urls: string[];
  method: HttpMethod | null;
  headers: string[];
  data: string | null;
  isJson: boolean;
  /** `-G`: the data goes into the URL. */
  dataInUrl: boolean;
  query: string[];
  user: string | null;
  bearer: string | null;
  userAgent: string | null;
  referer: string | null;
  cookies: string[];
}

function readArguments(words: readonly string[]) {
  const parts: CommandParts = {
    urls: [],
    method: null,
    headers: [],
    data: null,
    isJson: false,
    dataInUrl: false,
    query: [],
    user: null,
    bearer: null,
    userAgent: null,
    referer: null,
    cookies: [],
  };
  const leftOut = new Set<string>();
  let index = 0;

  /** Handles one option and tells whether it took the attached text as its value. */
  function readOption(
    typed: string,
    option: ReturnType<typeof findLongOption>,
    attached: string | null,
  ): boolean {
    if (!option) {
      throw new CurlImportError(`RestLab doesn't know the option ${typed}.`);
    }
    const { use, takesValue } = option;
    if (use.kind === "refuse") {
      throw new CurlImportError(`The option ${typed} ${use.reason}`);
    }

    let value = "";
    if (takesValue) {
      const next = attached ?? words[index++];
      if (next === undefined) {
        throw new CurlImportError(`The option ${typed} needs a value.`);
      }
      value = next;
    }
    if (use.kind === "note") leftOut.add(typed);
    if (use.kind === "use") applyOption(parts, use.as, typed, value);
    return takesValue;
  }

  while (index < words.length) {
    const word = words[index++] ?? "";
    if (word.startsWith("--") && word.length > 2) {
      const equals = word.indexOf("=");
      const typed = equals === -1 ? word : word.slice(0, equals);
      const attached = equals === -1 ? null : word.slice(equals + 1);
      readOption(typed, findLongOption(typed.slice(2)), attached);
    } else if (word.startsWith("-") && word.length > 1 && word !== "--") {
      // Short options can be combined, and the last one can have its value attached: -sSXPOST.
      for (let at = 1; at < word.length; at++) {
        const letter = word.charAt(at);
        const attached = word.slice(at + 1);
        const tookValue = readOption(
          `-${letter}`,
          findShortOption(letter),
          attached === "" ? null : attached,
        );
        if (tookValue) break;
      }
    } else if (word !== "--") {
      parts.urls.push(word);
    }
  }
  return { parts, leftOut };
}

function applyOption(
  parts: CommandParts,
  option: UsedOption,
  typed: string,
  value: string,
) {
  switch (option) {
    case "url":
      refuseFile(typed, value);
      parts.urls.push(value);
      break;
    case "request":
      parts.method = readMethod(value);
      break;
    case "header":
      refuseFile(typed, value);
      parts.headers.push(value);
      break;
    case "data":
      refuseFile(typed, value);
      addData(parts, value);
      break;
    case "data-raw":
      addData(parts, value);
      break;
    case "data-urlencode":
      addData(parts, urlEncodeData(typed, value));
      break;
    case "json":
      refuseFile(typed, value);
      parts.data = (parts.data ?? "") + value;
      parts.isJson = true;
      break;
    case "get":
      parts.dataInUrl = true;
      break;
    case "url-query":
      parts.query.push(
        value.startsWith("+") ? value.slice(1) : urlEncodeData(typed, value),
      );
      break;
    case "user":
      parts.user = value;
      break;
    case "oauth2-bearer":
      parts.bearer = value;
      break;
    case "user-agent":
      parts.userAgent = value;
      break;
    case "referer":
      // curl's own ";auto" only matters for redirects.
      parts.referer = value.replace(/;auto$/, "");
      break;
    case "cookie":
      if (!value.includes("=")) throw readsFile(typed);
      parts.cookies.push(value);
      break;
  }
}

function readsFile(typed: string): CurlImportError {
  return new CurlImportError(
    `The option ${typed} reads a file here, and RestLab can't read files. Put the content in the command instead.`,
  );
}

function refuseFile(typed: string, value: string) {
  if (value.startsWith("@")) throw readsFile(typed);
}

function readMethod(value: string): HttpMethod {
  const method = HTTP_METHODS.find((known) => known === value.toUpperCase());
  if (!method) {
    throw new CurlImportError(
      `RestLab can send ${HTTP_METHODS.join(", ")} requests only.`,
    );
  }
  return method;
}

function addData(parts: CommandParts, data: string) {
  parts.data = parts.data ? `${parts.data}&${data}` : data;
}

/** `content`, `=content`, or `name=content`. Only the content is encoded, as curl does it. */
function urlEncodeData(typed: string, value: string): string {
  const equals = value.indexOf("=");
  if (equals === -1 && value.includes("@")) throw readsFile(typed);
  const name = equals > 0 ? value.slice(0, equals + 1) : "";
  const content = encodeQueryText(value.slice(equals + 1))
    .replace(
      /[!'()*]/g,
      (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    )
    .replace(/%20/g, "+");
  return name + content;
}

function buildRequest(parts: CommandParts): {
  request: ImportedRequest;
  notes: string[];
} {
  const notes: string[] = [];
  const [typedUrl, ...otherUrls] = parts.urls;
  if (typedUrl === undefined || typedUrl.trim() === "") {
    throw new CurlImportError("The command has no URL.");
  }
  if (otherUrls.length > 0) {
    throw new CurlImportError(
      "The command has more than one URL. This also happens when a value with spaces is not in quotes.",
    );
  }

  const { url, user: urlUser } = takeCredentials(withScheme(typedUrl.trim()));
  const inUrl = parts.dataInUrl && parts.data !== null;
  const query = inUrl ? [parts.data ?? ""] : parts.query;
  const data = parts.dataInUrl ? null : parts.data;

  const { headers, removed } = readHeaders(parts.headers, notes);
  const isSet = (name: string) =>
    removed.has(name.toLowerCase()) ||
    headers.some((row) => row.key.toLowerCase() === name.toLowerCase());
  /** Headers curl would make from other options. One given with -H wins. */
  const addHeader = (key: string, value: string | null) => {
    if (value && !isSet(key)) headers.push({ key, value, enabled: true });
  };

  addHeader(
    "Authorization",
    authorization(parts.bearer, parts.user ?? urlUser, notes),
  );
  addHeader("User-Agent", parts.userAgent);
  addHeader("Referer", parts.referer);
  addHeader("Cookie", parts.cookies.join("; "));
  if (parts.isJson) {
    addHeader("Accept", "application/json");
    addHeader("Content-Type", "application/json");
  }

  const method = parts.method ?? (data === null ? "GET" : "POST");
  let body: RequestBody = { type: "none", content: "" };
  if (data !== null) {
    addHeader("Content-Type", "application/x-www-form-urlencoded");
    body = readBody(data, headers, notes);
    if (removed.has("content-type")) {
      notes.push("RestLab always sends a Content-Type with a body.");
    }
    if (method === "GET") {
      notes.push(
        "A GET request can't have a body in RestLab. The body is kept in the editor but not sent.",
      );
    }
  }

  const { auth, rest } = takeAuth(headers);
  return {
    request: {
      url: appendQuery(url, query),
      method,
      params: [],
      auth,
      headers: withoutDerivedType(rest, body),
      body,
    },
    notes,
  };
}

/** curl takes a URL without a scheme. One that starts with a variable may have its own. */
function withScheme(url: string): string {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(url) || /^[$%`]/.test(url)
    ? url
    : `http://${url}`;
}

/** RestLab refuses credentials in a URL, and curl sends them as a header anyway. */
function takeCredentials(url: string): { url: string; user: string | null } {
  const match = /^([^/?#]*\/\/)([^/?#]*)@/.exec(url);
  if (!match) return { url, user: null };
  const [whole, scheme = "", user = ""] = match;
  return { url: scheme + url.slice(whole.length), user: decodePercent(user) };
}

function decodePercent(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function authorization(
  bearer: string | null,
  user: string | null,
  notes: string[],
): string | null {
  if (bearer !== null) return `Bearer ${bearer}`;
  if (user === null) return null;
  if (!user.includes(":")) {
    notes.push(
      "The command has a user name without a password, so the password is empty.",
    );
  }
  const credentials = user.includes(":") ? user : `${user}:`;
  return `Basic ${bytesToBase64(new TextEncoder().encode(credentials))}`;
}

function readHeaders(lines: readonly string[], notes: string[]) {
  const headers: KeyValueRow[] = [];
  /** Lowercased names of headers the command tells curl not to send. */
  const removed = new Set<string>();

  for (const line of lines) {
    if (/[\r\n]/.test(line)) {
      throw new CurlImportError("A header in the command has a line break.");
    }
    const colon = line.indexOf(":");
    if (colon > 0) {
      const key = line.slice(0, colon).trim();
      const value = line.slice(colon + 1).trim();
      if (value === "") removed.add(key.toLowerCase());
      else headers.push({ key, value, enabled: true });
    } else if (/^[^:;]+;\s*$/.test(line)) {
      // "Name;" is how curl sends a header without a value.
      const key = line.slice(0, line.indexOf(";")).trim();
      headers.push({ key, value: "", enabled: true });
    } else {
      notes.push("A header without a colon was left out, as curl does.");
    }
  }
  return { headers, removed };
}

/** Moves an `Authorization` header to the Auth tab when that sends the same value (ADR-048). */
function takeAuth(headers: KeyValueRow[]): {
  auth: RequestAuth;
  rest: KeyValueRow[];
} {
  const isAuthorization = (row: KeyValueRow) =>
    row.key.toLowerCase() === "authorization";
  const [row, ...others] = headers.filter(isAuthorization);
  const auth = row && others.length === 0 ? authFromHeader(row.value) : null;
  return auth === null
    ? { auth: { type: "none" }, rest: headers }
    : { auth, rest: headers.filter((header) => !isAuthorization(header)) };
}

function contentType(headers: readonly KeyValueRow[]): string | null {
  return (
    headers.find((row) => row.key.toLowerCase() === "content-type")?.value ??
    null
  );
}

function readBody(
  data: string,
  headers: readonly KeyValueRow[],
  notes: string[],
): RequestBody {
  // A text field holds line feeds only, so the body would change without a word.
  const content = data.replace(/\r\n?/g, "\n");
  if (content !== data) {
    notes.push(
      "The line breaks in the body were changed from CRLF to LF. A multipart body doesn't work this way.",
    );
  }
  const media = parseContentType(contentType(headers));
  const isJson =
    media !== null &&
    classifyMediaType(media.essence) === "json" &&
    checkJsonBody(content) === null;
  return { type: isJson ? "json" : "text", content };
}

/** RestLab adds this `Content-Type` itself, so a row for it would only be in the way. */
function withoutDerivedType(
  headers: KeyValueRow[],
  body: RequestBody,
): KeyValueRow[] {
  if (body.type === "none") return headers;
  const derived = CONTENT_TYPE_FOR_BODY[body.type];
  return contentType(headers)?.toLowerCase() === derived
    ? headers.filter((row) => row.key.toLowerCase() !== "content-type")
    : headers;
}

function appendQuery(url: string, query: readonly string[]): string {
  const added = query.filter((part) => part !== "").join("&");
  if (added === "") return url;
  const hash = url.indexOf("#");
  const base = hash === -1 ? url : url.slice(0, hash);
  const separator = !base.includes("?") ? "?" : /[?&]$/.test(base) ? "" : "&";
  return base + separator + added + (hash === -1 ? "" : url.slice(hash));
}
