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
