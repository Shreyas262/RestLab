import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import type { FailureCode } from "@/domain/errors/failure-codes";
import {
  failureResult,
  responseResult,
  type ExecutionResult,
} from "@/execution/contract/result";
import { findAccessibilityProblems } from "@/test/axe";
import { makeResponse } from "@/test/fixtures/responses";
import { renderPlayground } from "./test-utils";

const API = "https://api.example.com";
const PASSPHRASE = "correct horse";

const ok = responseResult(makeResponse());
const historyTab = () => screen.getByRole("tab", { name: "History" });
const templatesTab = () => screen.getByRole("tab", { name: "Templates" });
const historyPanel = () => screen.getByRole("tabpanel", { name: "History" });
const question = () => screen.queryByRole("alertdialog");
/** What each entry says, without the time. */
const entries = () =>
  within(historyPanel())
    .queryAllByRole("listitem")
    .map((item) =>
      within(item)
        .getAllByRole("button")[0]
        ?.textContent?.replace(/\d+:\d+(\s?[ap]m)?/i, "·"),
    );
const entry = (path: string) =>
  within(historyPanel()).getByRole("button", {
    name: new RegExp(`^[A-Z]+ \\d+ .* /${path} api.example.com$`),
  });

async function renderReady() {
  const playground = renderPlayground();
  await screen.findByText(/^No saved templates yet/);
  const { user, url, send, calls } = playground;

  return {
    ...playground,
    /** Replaces the URL, sends, and answers. */
    async sendAndSettle(target: string, result: ExecutionResult = ok) {
      await user.clear(url());
      await user.type(url(), target);
      await user.click(send());
      await act(async () => calls.at(-1)?.settle(result));
    },
  };
}

describe("What the history holds (FR-11)", () => {
  test("starts empty and says how long it is kept", async () => {
    const { user } = await renderReady();
    await user.click(historyTab());

    expect(historyPanel().textContent).toBe(
      "No requests sent yet. Kept until you reload or close this page.",
    );
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test("lists sent requests with their final URL and outcome, newest first", async () => {
    const { user, method, sendAndSettle } = await renderReady();
    await sendAndSettle(
      `${API}/users`,
      responseResult(makeResponse({ status: 404, statusText: "Not Found" })),
    );
    await user.selectOptions(method(), "DELETE");
    await user.click(screen.getByRole("button", { name: "Add parameter" }));
    await user.type(
      screen.getByRole("textbox", { name: "Parameter 1 name" }),
      "id",
    );
    await sendAndSettle(`${API}/users`, failureResult("TIMEOUT", "browser"));

    await user.click(historyTab());

    expect(entries()).toEqual([
      "DELETE Timed out · /users?id= api.example.com",
      "GET 404 Not Found · /users api.example.com",
    ]);
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test.each<[FailureCode, string]>([
    ["NETWORK_ERROR", "Failed"],
    ["TIMEOUT", "Timed out"],
  ])("calls %s %s", async (code, words) => {
    const { user, sendAndSettle } = await renderReady();
    await sendAndSettle(API, failureResult(code, "browser"));
    await user.click(historyTab());
    expect(entries()).toEqual([`GET ${words} · / api.example.com`]);
  });

  test("holds a cancelled request, and not one that was refused", async () => {
    const { user, url, send } = await renderReady();
    await user.click(send());
    await user.type(url(), API);
    await user.click(send());
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await user.click(historyTab());

    expect(entries()).toEqual(["GET Cancelled · / api.example.com"]);
  });
});

describe("Loading from the history (FR-11)", () => {
  test("restores the whole request and sends nothing", async () => {
    const { user, url, method, strategy, executor, sendAndSettle } =
      await renderReady();
    await user.selectOptions(method(), "POST");
    await user.selectOptions(strategy(), "proxy");
    await user.click(screen.getByRole("tab", { name: "Body" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Body type" }),
      "text",
    );
    await user.type(screen.getByRole("textbox", { name: /body/i }), "the body");
    await sendAndSettle(`${API}/first`);
    await user.click(screen.getByRole("button", { name: "New request" }));
    await user.click(screen.getByRole("button", { name: "Replace" }));
    await waitFor(() => expect(url().value).toBe(""));

    await user.click(historyTab());
    await user.click(entry("first"));

    await waitFor(() => expect(url().value).toBe(`${API}/first`));
    expect(question()).toBeNull();
    expect(method().value).toBe("POST");
    expect(strategy().value).toBe("proxy");
    expect(screen.getByDisplayValue("the body")).toBeDefined();
    expect(screen.getByText("Request loaded from the history")).toBeDefined();
    expect(screen.getByText("From history")).toBeDefined();
    expect(entry("first").getAttribute("aria-current")).toBe("true");
    expect(executor).toHaveBeenCalledTimes(1);
  });

  test("asks before it replaces unsaved edits, and not between unchanged entries", async () => {
    const { user, url, sendAndSettle } = await renderReady();
    await sendAndSettle(`${API}/first`);
    await sendAndSettle(`${API}/second`);
    await user.click(historyTab());

    await user.click(entry("first"));
    expect(question()?.textContent).toContain(
      "Loading the request from the history replaces them.",
    );
    await user.click(screen.getByRole("button", { name: "Keep my edits" }));
    await waitFor(() => expect(question()).toBeNull());
    expect(url().value).toBe(`${API}/second`);

    await user.click(entry("first"));
    await user.click(screen.getByRole("button", { name: "Replace" }));
    await waitFor(() => expect(url().value).toBe(`${API}/first`));
    await user.click(entry("second"));
    await waitFor(() => expect(url().value).toBe(`${API}/second`));
    expect(question()).toBeNull();
  });

  test("an entry that is removed while it is in the editor counts as not saved", async () => {
    const { user, sendAndSettle } = await renderReady();
    await sendAndSettle(`${API}/first`);
    await user.click(historyTab());
    await user.click(entry("first"));
    await user.click(screen.getByRole("button", { name: "Replace" }));
    await screen.findByText("From history");

    await user.click(screen.getByRole("button", { name: "Clear history" }));

    expect(screen.queryByText("From history")).toBeNull();
    expect(screen.getByText(/Not saved/)).toBeDefined();
  });
});

describe("Removing from the history (FR-11, NFR-06)", () => {
  const removeButton = (path: string) =>
    within(historyPanel()).getByRole("button", {
      name: new RegExp(`^Remove GET /${path},`),
    });

  test("focus moves to the next entry, then to the one before, then to the tab", async () => {
    const { user, sendAndSettle } = await renderReady();
    for (const path of ["a", "b", "c"]) await sendAndSettle(`${API}/${path}`);
    await user.click(historyTab());

    await user.click(removeButton("b"));
    expect(document.activeElement).toBe(removeButton("a"));
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(removeButton("c"));
    await user.keyboard("{Enter}");

    expect(entries()).toEqual([]);
    expect(document.activeElement).toBe(historyTab());
  });

  test("Clear history removes everything and moves focus to the tab", async () => {
    const { user, sendAndSettle } = await renderReady();
    await sendAndSettle(`${API}/a`);
    await sendAndSettle(`${API}/b`);
    await user.click(historyTab());

    await user.click(screen.getByRole("button", { name: "Clear history" }));

    expect(entries()).toEqual([]);
    expect(document.activeElement).toBe(historyTab());
  });
});

describe("Encrypted templates and the history (FR-11, NFR-05)", () => {
  async function withEncryptedTemplate() {
    const playground = await renderReady();
    const { user, url } = playground;
    await playground.sendAndSettle(`${API}/open`);
    await user.clear(url());
    await user.type(url(), `${API}/secret`);
    await user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByRole("textbox", { name: "Name" }), "Secret");
    await user.click(
      dialog.getByRole("radio", { name: "Encrypt with a passphrase" }),
    );
    await user.type(dialog.getByLabelText("Passphrase"), PASSPHRASE);
    await user.type(dialog.getByLabelText("Confirm passphrase"), PASSPHRASE);
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await playground.sendAndSettle(`${API}/secret`);
    await playground.sendAndSettle(`${API}/secret/edited`);
    return playground;
  }

  async function expectOnlyOpenLeft(
    user: Awaited<ReturnType<typeof renderReady>>["user"],
  ) {
    await user.click(historyTab());
    await waitFor(() =>
      expect(entries()).toEqual(["GET 200 OK · /open api.example.com"]),
    );
  }

  test("locking the template removes what was sent from it", async () => {
    const { user } = await withEncryptedTemplate();
    await user.click(historyTab());
    expect(entries()).toHaveLength(3);

    await user.click(templatesTab());
    await user.click(screen.getByRole("button", { name: "Lock Secret" }));

    await expectOnlyOpenLeft(user);
  });

  test("so does deleting it", async () => {
    const { user } = await withEncryptedTemplate();
    await user.click(screen.getByRole("button", { name: "Delete Secret" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await expectOnlyOpenLeft(user);
  });

  test("an entry that was loaded and sent again is removed too", async () => {
    const { user, url, send, calls } = await withEncryptedTemplate();
    await user.click(historyTab());
    await user.click(entry("secret"));
    await user.click(screen.getByRole("button", { name: "Replace" }));
    await waitFor(() => expect(url().value).toBe(`${API}/secret`));
    await user.click(send());
    await act(async () => calls.at(-1)?.settle(ok));
    expect(entries()).toHaveLength(4);

    await user.click(templatesTab());
    await user.click(screen.getByRole("button", { name: "Lock Secret" }));

    await expectOnlyOpenLeft(user);
  });
});

describe("Templates and history tabs (NFR-06)", () => {
  test("the button for small screens counts the list that is selected", async () => {
    const { user, sendAndSettle } = await renderReady();
    await sendAndSettle(API);
    expect(screen.getByRole("button", { name: "Show (0)" })).toBeDefined();

    await user.click(historyTab());
    // Choosing a list also shows it.
    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(screen.getByRole("button", { name: "Show (1)" })).toBeDefined();
  });
});
