import { describe, expect, test } from "vitest";
import { findMatches, SEARCH_LIMIT } from "./search";

const found = (text: string, query: string) =>
  findMatches(text, query).matches.map(({ start, end }) =>
    text.slice(start, end),
  );

describe("findMatches (FR-05)", () => {
  test("finds every match in order, ignoring case, without overlaps", () => {
    expect(findMatches("Aa b aA", "aa")).toEqual({
      matches: [
        { start: 0, end: 2 },
        { start: 5, end: 7 },
      ],
      hasMore: false,
    });
    expect(found("aaaa", "aa")).toHaveLength(2);
  });

  test.each(["", "missing"])("finds nothing for %j", (query) => {
    expect(findMatches("some text", query)).toEqual({
      matches: [],
      hasMore: false,
    });
  });

  test("takes every character literally", () => {
    const special = String.raw`\ ^ $ . * + ? ( ) [ ] { } | / - " '`;
    expect(found(`a ${special} b`, special)).toEqual([special]);
    expect(found("abc", ".")).toEqual([]);
    expect(found("a  b", " ")).toHaveLength(2);
  });

  test("keeps positions right next to characters that change length in lower case", () => {
    expect(findMatches("İİ Ada 😀 ada", "ADA").matches).toEqual([
      { start: 3, end: 6 },
      { start: 10, end: 13 },
    ]);
    expect(found("x 😀 y", "😀")).toEqual(["😀"]);
  });

  test("stops at the limit and says that there are more", () => {
    expect(findMatches("a".repeat(SEARCH_LIMIT), "a")).toMatchObject({
      hasMore: false,
    });
    const result = findMatches("a".repeat(SEARCH_LIMIT + 1), "a");
    expect(result.matches).toHaveLength(1000);
    expect(result.hasMore).toBe(true);
  });
});
