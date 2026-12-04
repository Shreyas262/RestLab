import type { TextMatch } from "@/domain/response/search";

/** The names in the `::highlight()` rules in `globals.css`. */
const MATCH = "search-match";
const CURRENT = "search-current";

/** Turns positions in the element's text into ranges. A match can span several JSON tokens. */
export function rangesFor(
  root: HTMLElement,
  matches: readonly TextMatch[],
): Range[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  let nodeStart = 0;

  /** Both ends only move forward, so one walk through the text is enough. */
  function seek(position: number): [Node, number] | null {
    while (node !== null) {
      const length = node.nodeValue?.length ?? 0;
      if (position <= nodeStart + length) return [node, position - nodeStart];
      nodeStart += length;
      node = walker.nextNode();
    }
    return null;
  }

  return matches.flatMap(({ start, end }) => {
    const from = seek(start);
    const to = seek(end);
    if (!from || !to) return [];
    const range = document.createRange();
    range.setStart(...from);
    range.setEnd(...to);
    return [range];
  });
}

/**
 * Marks the matches without touching the text's own elements, which stays fast with
 * a large body (ADR-045). Returns a function that removes the marks.
 */
export function markMatches(
  scroller: HTMLElement,
  ranges: readonly Range[],
  current: Range,
): () => void {
  if (typeof Highlight === "undefined") return frameMatch(scroller, current);

  const others = ranges.filter((range) => range !== current);
  CSS.highlights.set(MATCH, new Highlight(...others));
  CSS.highlights.set(CURRENT, new Highlight(current));
  return () => {
    CSS.highlights.delete(MATCH);
    CSS.highlights.delete(CURRENT);
  };
}

/** For browsers without the Custom Highlight API: a frame around the current match only. */
function frameMatch(scroller: HTMLElement, current: Range): () => void {
  const { left, top, width, height } = positionIn(scroller, current);
  const frame = document.createElement("div");
  frame.dataset.searchFrame = "";
  frame.className = "pointer-events-none absolute rounded-xs outline-2";
  Object.assign(frame.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  scroller.append(frame);
  return () => frame.remove();
}

/** Scrolls only the text, and only when the match is out of sight. */
export function scrollToMatch(
  scroller: HTMLElement,
  match: Range,
  /** Height at the top that the find box covers. */
  covered: number,
) {
  const { left, top, width, height } = positionIn(scroller, match);
  const { scrollLeft, scrollTop, clientWidth, clientHeight } = scroller;

  if (top < scrollTop + covered || top + height > scrollTop + clientHeight) {
    scroller.scrollTop = top - clientHeight / 2;
  }
  if (left < scrollLeft || left + width > scrollLeft + clientWidth) {
    scroller.scrollLeft = left - clientWidth / 2;
  }
}

/** Where the range is in the scrolled content, whatever is in view now. */
function positionIn(scroller: HTMLElement, range: Range) {
  const outer = scroller.getBoundingClientRect();
  const inner = range.getBoundingClientRect();
  return {
    left: inner.left - outer.left - scroller.clientLeft + scroller.scrollLeft,
    top: inner.top - outer.top - scroller.clientTop + scroller.scrollTop,
    width: inner.width,
    height: inner.height,
  };
}
