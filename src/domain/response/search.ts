export interface TextMatch {
  start: number;
  end: number;
}

export interface SearchResult {
  /** In text order, without overlaps. */
  matches: TextMatch[];
  /** There are more matches than the limit allows. */
  hasMore: boolean;
}

export const SEARCH_LIMIT = 1000;

/** Finds plain text, ignoring case. A pattern, because lowercasing can change the length of a text. */
export function findMatches(
  text: string,
  query: string,
  limit = SEARCH_LIMIT,
): SearchResult {
  const matches: TextMatch[] = [];
  if (query === "") return { matches, hasMore: false };

  const pattern = new RegExp(
    query.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"),
    "giu",
  );
  for (const match of text.matchAll(pattern)) {
    if (matches.length === limit) return { matches, hasMore: true };
    matches.push({ start: match.index, end: match.index + match[0].length });
  }
  return { matches, hasMore: false };
}
