/** OD-6: above this decoded body size, JSON is shown as plain text without formatting or highlighting (ADR-023). */
export const FORMAT_LIMIT_BYTES = 256 * 1024;

/**
 * Indentation grows with the square of the nesting depth, so a few kilobytes of
 * brackets could format to hundreds of megabytes (ADR-023 note).
 */
export const MAX_FORMATTED_LENGTH = 4 * 1024 * 1024;

export function isWithinFormatLimit(sizeBytes: number): boolean {
  return sizeBytes <= FORMAT_LIMIT_BYTES;
}

export const TEXT_PIECE_LENGTH = 2000;

// Ends a piece between two ASCII characters where it can, so it never parts a letter
// from its accent, and otherwise not inside an emoji. The last case keeps broken text whole.
const PIECE = new RegExp(
  [
    `[^]{1,${TEXT_PIECE_LENGTH - 1}}[\\0-\\x7f](?=[\\0-\\x7f]|$)`,
    `[^]{1,${TEXT_PIECE_LENGTH}}(?![\\udc00-\\udfff])`,
    `[^]{1,${TEXT_PIECE_LENGTH}}`,
  ].join("|"),
  "g",
);

/**
 * Splits a long text into pieces that each get their own element. Browsers draw a
 * line of megabytes very slowly when it is a single piece of text (ADR-045).
 */
export function splitText(text: string): string[] {
  return text.length <= TEXT_PIECE_LENGTH ? [text] : (text.match(PIECE) ?? []);
}
