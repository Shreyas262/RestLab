import { describe, expect, test } from "vitest";
import {
  FORMAT_LIMIT_BYTES,
  isWithinFormatLimit,
  splitText,
  TEXT_PIECE_LENGTH,
} from "./display";

describe("isWithinFormatLimit (FR-05, NFR-03)", () => {
  test("the limit is 256 KB", () => {
    expect(FORMAT_LIMIT_BYTES).toBe(256 * 1024);
  });

  test("includes a body of exactly the limit and excludes one byte more", () => {
    expect(isWithinFormatLimit(FORMAT_LIMIT_BYTES)).toBe(true);
    expect(isWithinFormatLimit(FORMAT_LIMIT_BYTES + 1)).toBe(false);
  });

  test("includes an empty body", () => {
    expect(isWithinFormatLimit(0)).toBe(true);
  });
});

describe("splitText (NFR-03)", () => {
  test("leaves a short text whole", () => {
    expect(splitText("")).toEqual([""]);
    expect(splitText("a".repeat(TEXT_PIECE_LENGTH))).toHaveLength(1);
  });

  test.each([
    ["ASCII on one line", "a".repeat(5001)],
    ["lines", "one two\n".repeat(1000)],
    ["letters with accents", "e\u0301a".repeat(3000)],
    ["emoji", "😀".repeat(3001)],
    ["emoji at every position", `a${"😀b".repeat(3000)}`],
    ["half an emoji", "\ud83d".repeat(4001) + "\ude00".repeat(4001)],
  ])("loses nothing and parts no character: %s", (_name, text) => {
    const pieces = splitText(text);

    expect(pieces.join("") === text).toBe(true);
    expect(pieces.length).toBeGreaterThan(1);
    for (const piece of pieces) {
      expect(piece.length).toBeLessThanOrEqual(TEXT_PIECE_LENGTH);
      expect(piece.startsWith("\u0301")).toBe(false);
    }
    if (text.isWellFormed()) {
      expect(pieces.every((piece) => piece.isWellFormed())).toBe(true);
    }
  });
});
