import { formatJson, tokensToText } from "../response/json-tokens";

/** What is wrong with a JSON body, or `null` when it is valid. */
export function checkJsonBody(content: string): string | null {
  try {
    JSON.parse(content);
    return null;
  } catch (error) {
    const detail = error instanceof SyntaxError ? ` ${error.message}` : "";
    return `The body is not valid JSON.${detail}`;
  }
}

export type FormatJsonBodyResult =
  { ok: true; content: string } | { ok: false; message: string };

/** Re-indents a JSON body and keeps every value exactly as typed (ADR-025). */
export function formatJsonBody(content: string): FormatJsonBodyResult {
  const problem = checkJsonBody(content);
  if (problem !== null) return { ok: false, message: problem };

  const tokens = formatJson(content);
  return tokens
    ? { ok: true, content: tokensToText(tokens) }
    : { ok: false, message: "The body is nested too deeply to format." };
}
