import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { findAccessibilityProblems } from "@/test/axe";
import { renderPlayground } from "./test-utils";

const URL = "https://api.example.com/items";
const JSON_COMMAND = `curl -X PUT ${URL} -H 'X-Key: 1' --json '{"id":1}'`;

const menuButton = () => screen.getByRole("button", { name: "cURL" });
const dialog = () => screen.queryByRole("dialog", { name: "Import cURL" });
const question = () => screen.queryByRole("alertdialog");
const commandField = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Command" });
const requestPanel = () =>
  within(screen.getByRole("region", { name: "Request" }));

async function renderReady() {
  const playground = renderPlayground();
  await screen.findByText(/^No saved templates yet/);
  const { user, url } = playground;

  return {
    ...playground,
    async choose(item: "Import cURL" | "Copy as cURL") {
      await user.click(menuButton());
      await user.click(await screen.findByRole("menuitem", { name: item }));
    },
    async importCommand(command: string) {
      await user.click(menuButton());
      await user.click(
        await screen.findByRole("menuitem", { name: "Import cURL" }),
      );
      await user.click(await screen.findByRole("textbox", { name: "Command" }));
      await user.paste(command);
      await user.click(screen.getByRole("button", { name: "Import" }));
    },
    async pasteIntoUrl(text: string) {
      await user.click(url());
      await user.paste(text);
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Import cURL (FR-10)", () => {
  test("fills the editor and sends nothing", async () => {
    const { user, url, method, tab, executor, importCommand } =
      await renderReady();

    await importCommand(JSON_COMMAND);

    await waitFor(() => expect(dialog()).toBeNull());
    expect(question()).toBeNull();
    expect(method().value).toBe("PUT");
    expect(url().value).toBe(URL);
    expect(
      screen.getByRole<HTMLTextAreaElement>("textbox", { name: /body/i }).value,
    ).toBe('{"id":1}');
    await user.click(tab("Headers"));
    expect(screen.getByDisplayValue("X-Key")).toBeDefined();
    expect(executor).not.toHaveBeenCalled();
  });

  test("says what was imported, and returns focus to the menu button", async () => {
    const { importCommand } = await renderReady();

    await importCommand(`curl ${URL}`);

    const notice = await screen.findByText("Command imported into the editor.");
    expect(notice.closest("[aria-live=polite]")).not.toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(menuButton()));
  });

  test("the imported request is the one that is sent", async () => {
    const { user, calls, send, url, importCommand } = await renderReady();
    await importCommand(JSON_COMMAND);
    await waitFor(() => expect(dialog()).toBeNull());

    await user.type(url(), "/7");
    await user.click(send());

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]?.request).toMatchObject({
      url: `${URL}/7`,
      method: "PUT",
      body: { type: "json", content: '{"id":1}' },
    });
  });

  test("counts as not saved, so it is not replaced without a question", async () => {
    const { user, importCommand } = await renderReady();
    await importCommand(`curl ${URL}`);
    await waitFor(() => expect(dialog()).toBeNull());

    expect(requestPanel().getByText(/Not saved/)).toBeDefined();
    await user.click(screen.getByRole("button", { name: "New request" }));
    expect(question()).not.toBeNull();
  });

  test("keeps the chosen strategy", async () => {
    const { user, url, strategy, importCommand } = await renderReady();
    await user.selectOptions(strategy(), "proxy");

    await importCommand(`curl ${URL}`);
    await user.click(await screen.findByRole("button", { name: "Replace" }));

    await waitFor(() => expect(url().value).toBe(URL));
    expect(strategy().value).toBe("proxy");
  });

  test("Keep my edits leaves the editor alone and the command in the dialog", async () => {
    const { user, importCommand } = await renderReady();
    await user.type(
      screen.getByRole("textbox", { name: "URL" }),
      "https://mine.example",
    );

    await importCommand(JSON_COMMAND);
    expect((await screen.findByRole("alertdialog")).textContent).toContain(
      "Importing the command replaces them.",
    );
    await user.click(screen.getByRole("button", { name: "Keep my edits" }));

    await waitFor(() => expect(question()).toBeNull());
    expect(commandField().value).toBe(JSON_COMMAND);
    expect(screen.getByDisplayValue("https://mine.example")).toBeDefined();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).toBeNull());
  });

  test("explains a command it can't read, and clears the message on the next edit", async () => {
    const { user, importCommand } = await renderReady();

    await importCommand(`curl -F file=@a.png ${URL}`);

    const error = await screen.findByRole("alert");
    expect(error.textContent).toContain("-F sends a multipart form");
    expect(commandField().getAttribute("aria-describedby")).toBe(error.id);
    expect(document.activeElement).toBe(commandField());
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.keyboard("x");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "URL" }).value,
    ).toBe("");
  });

  test("lists what was left out until it is dismissed", async () => {
    const { user, url, importCommand } = await renderReady();

    await importCommand(`curl -k ${URL} | jq .`);

    const notes = await screen.findByRole("group", {
      name: "Imported, with changes",
    });
    expect(
      within(notes)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      "Left out, because RestLab has no such setting: -k.",
      "Only the first command was read. The rest was left out.",
    ]);
    await waitFor(() => expect(dialog()).toBeNull());
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.click(
      screen.getByRole("button", { name: "Dismiss import notes" }),
    );
    expect(screen.queryByText("Imported, with changes")).toBeNull();
    expect(document.activeElement).toBe(url());
  });

  test("the notes go away with the request they are about", async () => {
    const { user, importCommand } = await renderReady();
    await importCommand(`curl -k ${URL}`);
    await screen.findByText("Imported, with changes");

    await user.click(screen.getByRole("button", { name: "New request" }));
    await user.click(screen.getByRole("button", { name: "Replace" }));

    await waitFor(() =>
      expect(screen.queryByText("Imported, with changes")).toBeNull(),
    );
  });
});

describe("A curl command pasted into the URL field (FR-10)", () => {
  test("is imported, also with several lines", async () => {
    const { url, method, executor, pasteIntoUrl } = await renderReady();

    await pasteIntoUrl(`curl '${URL}' \\\n  -X DELETE \\\n  -H 'X-Key: 1'\n`);

    await waitFor(() => expect(url().value).toBe(URL));
    expect(method().value).toBe("DELETE");
    expect(dialog()).toBeNull();
    expect(executor).not.toHaveBeenCalled();
  });

  test("asks before it replaces unsaved edits", async () => {
    const { user, url, pasteIntoUrl } = await renderReady();
    await user.type(url(), "https://mine.example");

    await pasteIntoUrl(`curl ${URL}`);
    await user.click(
      await screen.findByRole("button", { name: "Keep my edits" }),
    );

    await waitFor(() => expect(question()).toBeNull());
    expect(url().value).toBe("https://mine.example");
    await waitFor(() => expect(document.activeElement).toBe(url()));
  });

  test("opens the dialog with the command and the reason when it can't be read", async () => {
    const { user, url, pasteIntoUrl } = await renderReady();
    const command = `curl -I ${URL}`;

    await pasteIntoUrl(command);

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(commandField().value).toBe(command);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).toBeNull());
    expect(url().value).toBe("");
    expect(document.activeElement).toBe(url());
  });

  test("anything else is pasted as text", async () => {
    const { url, pasteIntoUrl } = await renderReady();
    await pasteIntoUrl("https://curl.se/docs");
    expect(url().value).toBe("https://curl.se/docs");
  });
});

describe("Copy as cURL (FR-10)", () => {
  test("copies the request as it is in the editor and confirms it", async () => {
    const { user, url, method, executor, choose } = await renderReady();
    await user.selectOptions(method(), "DELETE");
    await user.type(url(), `${URL}/7`);

    await choose("Copy as cURL");

    expect(await screen.findByText("Copied as cURL")).toBeDefined();
    expect(await navigator.clipboard.readText()).toBe(
      `curl --location --request DELETE '${URL}/7'`,
    );
    expect(executor).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(menuButton()));
  });

  test("refuses a request with errors, shows them, and moves there", async () => {
    const { url, choose } = await renderReady();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");

    await choose("Copy as cURL");

    expect(
      await screen.findByText("Command not copied. Enter a URL."),
    ).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(url()));
    expect(writeText).not.toHaveBeenCalled();
  });

  test("says when the browser does not allow copying", async () => {
    const { user, url, choose } = await renderReady();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );
    await user.type(url(), URL);

    await choose("Copy as cURL");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "The browser did not allow copying the command.",
    );
  });
});
