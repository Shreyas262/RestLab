import { splitText } from "@/domain/response/display";

/** Text that stays quick to scroll and to search, however long a line is. */
export function TextPieces({ text }: { text: string }) {
  const pieces = splitText(text);
  return pieces.length === 1
    ? text
    : pieces.map((piece, index) => <span key={index}>{piece}</span>);
}
