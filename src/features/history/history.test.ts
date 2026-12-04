import { describe, expect, test } from "vitest";
import { failureResult, responseResult } from "@/execution/contract/result";
import { makeRequest } from "@/test/fixtures/requests";
import { makeResponse } from "@/test/fixtures/responses";
import {
  addEntry,
  EMPTY_HISTORY,
  forgetTemplate,
  MAX_HISTORY_ENTRIES,
  outcomeOf,
  removeEntry,
  type History,
  type SentRequest,
} from "./history";

const sent = (overrides: Partial<SentRequest> = {}): SentRequest => ({
  request: makeRequest(),
  sentAt: 1000,
  outcome: { kind: "response", status: 200, statusText: "OK" },
  encryptedTemplateId: null,
  ...overrides,
});
const times = (history: History) =>
  history.entries.map((entry) => entry.sentAt);

describe("Request history (FR-11, NFR-05)", () => {
  test("puts the newest first and keeps at most 50", () => {
    let history = EMPTY_HISTORY;
    for (let sentAt = 1; sentAt <= 52; sentAt++) {
      history = addEntry(history, sent({ sentAt }));
    }

    expect(MAX_HISTORY_ENTRIES).toBe(50);
    expect(history.entries).toHaveLength(50);
    expect(times(history).slice(0, 2)).toEqual([52, 51]);
    expect(times(history).at(-1)).toBe(3);
  });

  test("keeps the same request as often as it was sent, and removes one of them", () => {
    const history = addEntry(addEntry(EMPTY_HISTORY, sent()), sent());
    const [newest, oldest] = history.entries;

    expect(newest?.id).not.toBe(oldest?.id);
    expect(removeEntry(history, newest?.id ?? 0).entries).toEqual([oldest]);
  });

  test("keeps the outcome but not the response", () => {
    const outcome = outcomeOf(
      responseResult(
        makeResponse({
          status: 404,
          statusText: "Not Found",
          rawBody: "secret",
          headers: [{ name: "x", value: "secret" }],
        }),
      ),
    );

    expect(outcome).toEqual({
      kind: "response",
      status: 404,
      statusText: "Not Found",
    });
    expect(outcomeOf(failureResult("TIMEOUT", "proxy"))).toEqual({
      kind: "failure",
      code: "TIMEOUT",
    });
  });

  test("forgets what was sent from an encrypted template, and only that", () => {
    let history = addEntry(EMPTY_HISTORY, sent({ sentAt: 1 }));
    history = addEntry(history, sent({ sentAt: 2, encryptedTemplateId: "a" }));
    history = addEntry(history, sent({ sentAt: 3, encryptedTemplateId: "b" }));

    expect(times(forgetTemplate(history, "a", 4))).toEqual([3, 1]);
  });

  test("leaves out a request whose template was locked while it was running", () => {
    const history = forgetTemplate(EMPTY_HISTORY, "a", 10);

    expect(
      addEntry(history, sent({ sentAt: 9, encryptedTemplateId: "a" })).entries,
    ).toEqual([]);
    // Unlocked again, and sent after that.
    expect(
      addEntry(history, sent({ sentAt: 11, encryptedTemplateId: "a" })).entries,
    ).toHaveLength(1);
  });
});
