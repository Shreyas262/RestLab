import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import type { NormalizedResponse } from "@/domain/response/model";
import { findMatches } from "@/domain/response/search";
import { markMatches, rangesFor, scrollToMatch } from "../search-marks";

export const SEARCH_DELAY_MS = 250;

/** Kept by the response inspector, so it survives another tab and the next response. */
export interface BodySearchState {
  open: boolean;
  query: string;
}

interface Jump {
  index: number;
  /** A match position means something only for the body it was found in. */
  response: NormalizedResponse;
}

/** Finds the query in the shown text, marks the matches, and moves between them. */
export function useBodySearch(
  { open, query }: BodySearchState,
  text: string,
  response: NormalizedResponse,
  scrollerRef: RefObject<HTMLElement | null>,
  coveredHeight: number,
) {
  // What is searched for. It follows the field after a short pause in typing.
  const [applied, setApplied] = useState(query);
  // Set only when the user searches or moves, so a new response does not scroll by itself.
  const [jump, setJump] = useState<Jump | null>(null);
  const { matches, hasMore } = findMatches(text, open ? applied : "");
  const index = jump?.response === response ? jump.index : 0;

  function apply() {
    setApplied(query);
    setJump({ index: 0, response });
  }

  useEffect(() => {
    if (query === applied) return;
    const timer = setTimeout(() => {
      setApplied(query);
      setJump({ index: 0, response });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query, applied, response]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || matches.length === 0) return;
    const ranges = rangesFor(scroller, matches);
    const current = ranges[index];
    if (!current) return;
    return markMatches(scroller, ranges, current);
  }, [matches, index, scrollerRef]);

  const scrollToCurrent = useEffectEvent(() => {
    const scroller = scrollerRef.current;
    const match = matches[index];
    if (!scroller || !match) return;
    const [current] = rangesFor(scroller, [match]);
    if (current) scrollToMatch(scroller, current, coveredHeight);
  });

  useEffect(() => {
    if (jump !== null) scrollToCurrent();
  }, [jump]);

  return {
    /** Null while there is nothing to count. */
    result:
      applied === "" || query === ""
        ? null
        : { index, total: matches.length, hasMore },
    /** Moves to the next (1) or previous (-1) match, around the ends. */
    move(step: 1 | -1) {
      if (query !== applied) {
        apply();
      } else if (matches.length > 0) {
        const next = (index + step + matches.length) % matches.length;
        setJump({ index: next, response });
      }
    },
  };
}
