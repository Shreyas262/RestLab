import type { RequestConfig } from "@/domain/request/schema";
import type { FailureCode } from "@/domain/errors/failure-codes";
import type { ExecutionResult } from "@/execution/contract/result";

export const MAX_HISTORY_ENTRIES = 50;

/** The response itself is not kept. It can have megabytes. */
export type HistoryOutcome =
  | { kind: "response"; status: number; statusText: string }
  | { kind: "failure"; code: FailureCode };

export interface SentRequest {
  request: RequestConfig;
  sentAt: number;
  outcome: HistoryOutcome;
  /** The encrypted template it was sent from. Locking that template removes the entry (ADR-047). */
  encryptedTemplateId: string | null;
}

export interface HistoryEntry extends SentRequest {
  id: number;
}

export interface History {
  /** Newest first. */
  entries: readonly HistoryEntry[];
  nextId: number;
  /** When each encrypted template was last locked or deleted. */
  forgottenAt: ReadonlyMap<string, number>;
}

export const EMPTY_HISTORY: History = {
  entries: [],
  nextId: 1,
  forgottenAt: new Map(),
};

export function outcomeOf(result: ExecutionResult): HistoryOutcome {
  return result.kind === "response"
    ? {
        kind: "response",
        status: result.response.status,
        statusText: result.response.statusText,
      }
    : { kind: "failure", code: result.failure.code };
}

export function addEntry(history: History, sent: SentRequest): History {
  const forgottenAt =
    sent.encryptedTemplateId === null
      ? undefined
      : history.forgottenAt.get(sent.encryptedTemplateId);
  // The template was locked while the request was running.
  if (forgottenAt !== undefined && sent.sentAt <= forgottenAt) return history;

  return {
    ...history,
    entries: [{ ...sent, id: history.nextId }, ...history.entries].slice(
      0,
      MAX_HISTORY_ENTRIES,
    ),
    nextId: history.nextId + 1,
  };
}

export function removeEntry(history: History, id: number): History {
  return {
    ...history,
    entries: history.entries.filter((entry) => entry.id !== id),
  };
}

export function forgetTemplate(
  history: History,
  templateId: string,
  now: number,
): History {
  return {
    ...history,
    entries: history.entries.filter(
      (entry) => entry.encryptedTemplateId !== templateId,
    ),
    forgottenAt: new Map(history.forgottenAt).set(templateId, now),
  };
}
