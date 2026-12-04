import { useState } from "react";
import {
  addEntry,
  EMPTY_HISTORY,
  forgetTemplate,
  removeEntry,
  type HistoryEntry,
  type SentRequest,
} from "./history";

export interface RequestHistory {
  /** Newest first. */
  entries: readonly HistoryEntry[];
  add(sent: SentRequest): void;
  remove(id: number): void;
  clear(): void;
  /** Removes what was sent from an encrypted template once its content must not be readable. */
  forgetTemplate(templateId: string): void;
}

/** The requests sent since the page was loaded. They live in state only, so a reload clears them (ADR-047). */
export function useHistory(): RequestHistory {
  const [history, setHistory] = useState(EMPTY_HISTORY);

  return {
    entries: history.entries,
    add: (sent) => setHistory((current) => addEntry(current, sent)),
    remove: (id) => setHistory((current) => removeEntry(current, id)),
    clear: () => setHistory((current) => ({ ...current, entries: [] })),
    forgetTemplate(templateId) {
      const now = Date.now();
      setHistory((current) => forgetTemplate(current, templateId, now));
    },
  };
}
