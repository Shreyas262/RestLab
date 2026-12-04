import { HistoryIcon, XIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import type { FailureCode } from "@/domain/errors/failure-codes";
import { buildFinalUrl } from "@/domain/request/build-url";
import {
  statusTone,
  type StatusTone,
} from "@/features/playground/response-view";
import { cn } from "@/lib/utils";
import type { HistoryEntry } from "../history";
import type { RequestHistory } from "../use-history";

const KEPT_UNTIL = "Kept until you reload or close this page.";

interface HistoryListProps {
  history: RequestHistory;
  loadedId: number | null;
  onLoad: (entry: HistoryEntry) => void;
  /** Called when the button that had focus is gone and no entry is left to take it. */
  onEmptied: () => void;
}

export function HistoryList({
  history,
  loadedId,
  onLoad,
  onEmptied,
}: HistoryListProps) {
  const listRef = useRef<HTMLUListElement>(null);

  if (history.entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-3 py-6 text-center">
        <HistoryIcon
          aria-hidden="true"
          className="size-6 text-muted-foreground"
        />
        <p className="text-balance text-muted-foreground">
          No requests sent yet. {KEPT_UNTIL}
        </p>
      </div>
    );
  }

  function remove(index: number, id: number) {
    const buttons = listRef.current?.querySelectorAll<HTMLElement>(
      "[data-remove-entry]",
    );
    const neighbor = buttons?.[index + 1] ?? buttons?.[index - 1];
    history.remove(id);
    if (neighbor) neighbor.focus();
    else onEmptied();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{KEPT_UNTIL}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Clear history"
          title="Clear history"
          onClick={() => {
            history.clear();
            onEmptied();
          }}
        >
          Clear
        </Button>
      </div>
      <ul
        ref={listRef}
        // Stacked, a long list would push the editor far down. The padding keeps focus outlines in view.
        className="-m-1 flex flex-col gap-1 p-1 max-xl:max-h-96 max-xl:overflow-y-auto"
      >
        {history.entries.map((entry, index) => (
          <HistoryItem
            key={entry.id}
            entry={entry}
            loaded={entry.id === loadedId}
            onLoad={() => onLoad(entry)}
            onRemove={() => remove(index, entry.id)}
          />
        ))}
      </ul>
    </div>
  );
}

const TONE_CLASSES: Readonly<Record<StatusTone, string>> = {
  success: "text-success",
  redirect: "text-foreground",
  clientError: "text-warning",
  serverError: "text-destructive",
  other: "text-foreground",
};

interface HistoryItemProps {
  entry: HistoryEntry;
  loaded: boolean;
  onLoad: () => void;
  onRemove: () => void;
}

function HistoryItem({ entry, loaded, onLoad, onRemove }: HistoryItemProps) {
  const { request, outcome } = entry;
  const url = buildFinalUrl(request.url, request.params) ?? request.url;
  const { host, path } = splitUrl(url);
  const sentAt = new Date(entry.sentAt);
  const time = sentAt.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <li
      className={cn("flex items-center gap-1 rounded-lg", loaded && "bg-muted")}
    >
      <button
        type="button"
        onClick={onLoad}
        aria-current={loaded ? "true" : undefined}
        title={`${url}\n${sentAt.toLocaleString()}`}
        // `relative` keeps the hidden status text inside the list's own scrolling.
        className="relative flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted"
      >
        <span className="flex w-full items-center gap-2 text-xs">
          <span className="font-mono font-semibold">{request.method}</span>{" "}
          <span
            className={cn(
              "truncate font-medium",
              outcome.kind === "response"
                ? TONE_CLASSES[statusTone(outcome.status)]
                : outcome.code === "CANCELLED"
                  ? "text-muted-foreground"
                  : "text-destructive",
            )}
          >
            {outcome.kind === "response" ? (
              <>
                {outcome.status}{" "}
                <span className="sr-only">{outcome.statusText}</span>
              </>
            ) : (
              describeFailure(outcome.code)
            )}
          </span>{" "}
          <span className="ml-auto shrink-0 text-muted-foreground">{time}</span>
        </span>{" "}
        {/* Right to left, so the cut is at the start. The end tells requests to one API apart. */}
        <span className="w-full truncate text-left font-mono text-xs [direction:rtl]">
          <bdi dir="ltr">{path}</bdi>
        </span>{" "}
        <span className="w-full truncate text-xs text-muted-foreground">
          {host}
        </span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        data-remove-entry=""
        aria-label={`Remove ${request.method} ${path}, ${time}`}
        title="Remove from history"
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </li>
  );
}

/** Only valid URLs are sent, so the fallback is for safety. */
function splitUrl(url: string): { host: string; path: string } {
  try {
    const { host, pathname, search } = new URL(url);
    return { host, path: pathname + search };
  } catch {
    return { host: "", path: url };
  }
}

function describeFailure(code: FailureCode): string {
  if (code === "CANCELLED") return "Cancelled";
  return code === "TIMEOUT" ? "Timed out" : "Failed";
}
