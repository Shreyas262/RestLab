import type { PreparedRequest } from "../prepare-request";

/**
 * The request as a `curl` command for bash, or `null` when the body has a null
 * character, which no command can hold (ADR-044).
 */
export function toCurl({
  url,
  method,
  headers,
  body,
}: PreparedRequest): string | null {
  if (body?.includes("\0")) return null;

  // RestLab follows redirects, and curl does so only when asked.
  let command = "curl --location";
  // Otherwise curl reads these as a pattern for several URLs.
  if (/[[\]{}]/.test(url)) command += " --globoff";
  // With --request, curl would keep the method on every redirect.
  if (method !== (body === null ? "GET" : "POST")) {
    command += ` --request ${method}`;
  }

  const lines = [`${command} ${quote(url)}`];
  for (const [name, value] of headers) {
    // "Name:" would remove the header. "Name;" sends it without a value.
    const header = value.trim() === "" ? `${name};` : `${name}: ${value}`;
    lines.push(`--header ${quote(header)}`);
  }
  // Not --data, which reads a file when the text starts with @.
  if (body !== null) lines.push(`--data-raw ${quote(body)}`);
  return lines.join(" \\\n  ");
}

// Every control character but the line feed. A terminal may act on one when the command is pasted.
const CONTROL = /[\0-\x09\x0b-\x1f\x7f-\x9f]/;

/** Single quotes turn off every special character, so nothing in a value can run. */
function quote(value: string): string {
  if (!CONTROL.test(value)) return `'${value.replaceAll("'", "'\\''")}'`;

  const escaped = value.replace(
    /[\\'\0-\x1f\x7f-\x9f]/g,
    (char) =>
      ESCAPES.get(char) ??
      `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
  return `$'${escaped}'`;
}

const ESCAPES = new Map([
  ["\\", "\\\\"],
  ["'", "\\'"],
  ["\n", "\\n"],
  ["\r", "\\r"],
  ["\t", "\\t"],
]);
