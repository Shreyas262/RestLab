import { ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";
import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** What the box covers at the top of the text. The text gets this much room above it. */
export const FIND_BOX_HEIGHT = 56;

export interface FindResult {
  index: number;
  total: number;
  /** There are more matches than are counted. */
  hasMore: boolean;
}

interface FindBoxProps {
  inputRef: Ref<HTMLInputElement>;
  query: string;
  onQueryChange: (query: string) => void;
  result: FindResult | null;
  onMove: (step: 1 | -1) => void;
  onClose: () => void;
}

/** Floats over the top right corner of the body, like the one in a code editor. */
export function FindBox({
  inputRef,
  query,
  onQueryChange,
  result,
  onMove,
  onClose,
}: FindBoxProps) {
  const nothingFound = result?.total === 0;
  const canMove = result !== null && result.total > 0;

  return (
    <div
      role="search"
      aria-label="Body"
      className="absolute top-2 right-4 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
    >
      <Input
        ref={inputRef}
        type="text"
        aria-label="Find in body"
        placeholder="Find"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onMove(event.shiftKey ? -1 : 1);
        }}
        className="h-7 w-40 min-w-0 shrink font-mono text-xs md:text-xs"
      />
      <p
        role="status"
        className={
          nothingFound
            ? "min-w-16 shrink-0 px-1 text-xs text-destructive"
            : "min-w-16 shrink-0 px-1 text-xs text-muted-foreground"
        }
      >
        {result && describe(result)}
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Previous match"
        title="Previous match (Shift+Enter)"
        disabled={!canMove}
        onClick={() => onMove(-1)}
      >
        <ChevronUpIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Next match"
        title="Next match (Enter)"
        disabled={!canMove}
        onClick={() => onMove(1)}
      >
        <ChevronDownIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Close search"
        title="Close (Escape)"
        onClick={onClose}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}

function describe({ index, total, hasMore }: FindResult): string {
  if (total === 0) return "No results";
  const count = total.toLocaleString("en-US");
  return `${(index + 1).toLocaleString("en-US")} of ${count}${hasMore ? "+" : ""}`;
}
