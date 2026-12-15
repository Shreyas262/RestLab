import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { templateFailure } from "@/domain/templates/errors";
import { PLAIN_TEXT_WARNING } from "@/features/templates/save-form";
import { openTemplateStore } from "@/features/templates/template-store";
import { makeRequest } from "@/test/fixtures/requests";
import { makePlainTemplate } from "@/test/fixtures/templates";
import {
  fakeTemplateServices,
  holdableTemplateServices,
  putDamagedRecord,
} from "@/test/template-services";
import { renderPlayground } from "./test-utils";

const PASSPHRASE = "correct horse battery";
const EMPTY_LIST = "No saved templates yet. Use Save in the request panel.";

type Storage = "plain" | { passphrase: string; confirm?: string };

async function openSaveDialog(user: UserEvent, button = "Save") {
  if (button === "Save as new") {
    await user.click(screen.getByRole("button", { name: "More ways to save" }));
    await user.click(screen.getByRole("menuitem", { name: button }));
  } else {
    await user.click(screen.getByRole("button", { name: button }));
  }
  return screen.findByRole("dialog", { name: "Save as template" });
}

async function fillSaveDialog(
  user: UserEvent,
  dialog: HTMLElement,
  name: string,
  storage: Storage,
) {
  await user.type(within(dialog).getByRole("textbox", { name: "Name" }), name);
  if (storage === "plain") {
    await user.click(
      within(dialog).getByRole("radio", { name: "Save without encryption" }),
    );
  } else {
    await user.click(
      within(dialog).getByRole("radio", { name: "Encrypt with a passphrase" }),
    );
    await user.type(
      within(dialog).getByLabelText("Passphrase"),
      storage.passphrase,
    );
    await user.type(
      within(dialog).getByLabelText("Confirm passphrase"),
      storage.confirm ?? storage.passphrase,
    );
  }
  await user.click(within(dialog).getByRole("button", { name: "Save" }));
}

async function saveAs(
  user: UserEvent,
  name: string,
  storage: Storage,
  button = "Save",
) {
  const dialog = await openSaveDialog(user, button);
  await fillSaveDialog(user, dialog, name, storage);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

/** Answers the question that comes before unsaved edits are replaced. */
async function replaceEdits(user: UserEvent) {
  const dialog = await screen.findByRole("alertdialog", {
    name: "Replace your unsaved edits?",
  });
  await user.click(within(dialog).getByRole("button", { name: "Replace" }));
}

function templateButton(name: string) {
  return screen.getByRole("button", { name: new RegExp(`^${name}`) });
}

/** Saves a template in one render, then renders again on the same database, like a reload. */
async function savedThenReloaded(storage: Storage) {
  const services = fakeTemplateServices();
  const first = renderPlayground(services);
  await screen.findByText(EMPTY_LIST);
  await first.user.type(first.url(), "https://api.example.com/users");
  await first.user.selectOptions(first.method(), "POST");
  await first.user.click(first.tab("Body"));
  await first.user.selectOptions(
    screen.getByRole("combobox", { name: "Body type" }),
    "json",
  );
  await first.user.type(
    screen.getByRole("textbox", { name: "Body" }),
    '{{"name":"Ada"}',
  );
  await saveAs(first.user, "Create user", storage);
  first.unmount();

  const second = renderPlayground(fakeTemplateServices(services.factory));
  await screen.findByRole("button", { name: /^Create user/ });
  return second;
}

describe("Saving templates (FR-03)", () => {
  test("starts with an empty list", async () => {
    renderPlayground();
    expect(await screen.findByText(EMPTY_LIST)).toBeDefined();
  });

  test("requires a storage choice, with neither option selected at first", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    const dialog = await openSaveDialog(user);

    for (const radio of within(dialog).getAllByRole("radio")) {
      expect((radio as HTMLInputElement).checked).toBe(false);
    }
    await user.type(
      within(dialog).getByRole("textbox", { name: "Name" }),
      "Users",
    );
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(
      within(dialog).getByText("Choose how to store the template."),
    ).toBeDefined();
  });

  test("warns before saving without encryption", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    const dialog = await openSaveDialog(user);

    expect(within(dialog).queryByText(PLAIN_TEXT_WARNING)).toBeNull();
    await user.click(
      within(dialog).getByRole("radio", { name: "Save without encryption" }),
    );
    expect(within(dialog).getByText(PLAIN_TEXT_WARNING)).toBeDefined();
  });

  test("saves a plain template without sending the request", async () => {
    const { user, url, executor } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");

    await saveAs(user, "Users", "plain");

    expect(templateButton("Users").textContent).toContain("GET");
    expect(screen.getByText("Template:").closest("p")?.textContent).toBe(
      "Template: Users",
    );
    expect(executor).not.toHaveBeenCalled();
  });

  test("checks the passphrase fields", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/private");

    let dialog = await openSaveDialog(user);
    await fillSaveDialog(user, dialog, "Private", { passphrase: "short" });
    expect(
      within(dialog).getByText("Use at least 8 characters."),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    dialog = await openSaveDialog(user);
    await fillSaveDialog(user, dialog, "Private", {
      passphrase: PASSPHRASE,
      confirm: "something else",
    });
    expect(
      within(dialog).getByText("The passphrases do not match."),
    ).toBeDefined();
  });

  test("saves an encrypted template that stays unlocked", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/private");

    await saveAs(user, "Private", { passphrase: PASSPHRASE });

    expect(templateButton("Private").textContent).toContain("Unlocked");
  });

  test("shows a taken name next to the name field", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Users", "plain");

    const dialog = await openSaveDialog(user, "Save as new");
    await fillSaveDialog(user, dialog, "users", "plain");

    expect(
      await within(dialog).findByText(
        "A template with this name already exists.",
      ),
    ).toBeDefined();
  });

  test("offers Save as new only once a template is loaded", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    const menu = () =>
      screen.queryByRole("button", { name: "More ways to save" });
    expect(menu()).toBeNull();

    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Users", "plain");

    expect(menu()).not.toBeNull();
  });

  test("Save as new keeps the original and loads the copy", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Users", "plain");

    await saveAs(user, "Users copy", "plain", "Save as new");

    expect(templateButton("Users ")).toBeDefined();
    expect(templateButton("Users copy").getAttribute("aria-current")).toBe(
      "true",
    );
  });
});

describe("A template needs a URL (FR-03, NFR-06)", () => {
  const MESSAGE = "Enter a URL to save the template.";
  const announcement = () => screen.queryByText(/^Template not saved\./);

  async function expectRefused(url: HTMLInputElement) {
    await waitFor(() => expect(document.activeElement).toBe(url));
    expect(url.getAttribute("aria-invalid")).toBe("true");
    expect(
      document.getElementById(url.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toBe(MESSAGE);
    expect(announcement()?.textContent).toBe(`Template not saved. ${MESSAGE}`);
    expect(announcement()?.parentElement?.getAttribute("aria-live")).toBe(
      "assertive",
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  }

  test.each([
    ["is blank", ""],
    ["holds only spaces", "   "],
  ])(
    "Save on a new request is refused while the URL %s",
    async (_label, typed) => {
      const { user, url } = renderPlayground();
      await screen.findByText(EMPTY_LIST);
      if (typed) await user.type(url(), typed);

      await user.click(screen.getByRole("button", { name: "Save" }));

      await expectRefused(url());
      expect(screen.getByText(EMPTY_LIST)).toBeDefined();
    },
  );

  test("announces the refusal again on every try", async () => {
    const { user } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    const save = screen.getByRole("button", { name: "Save" });

    await user.click(save);
    const first = await screen.findByText(`Template not saved. ${MESSAGE}`);
    await user.click(save);

    await waitFor(() => expect(announcement()).not.toBe(first));
    expect(announcement()?.textContent).toBe(`Template not saved. ${MESSAGE}`);
  });

  test("the update and Save as new of a loaded template are refused", async () => {
    const { user, url } = await savedThenReloaded("plain");
    await user.click(templateButton("Create user"));
    await user.clear(url());

    await user.click(screen.getByRole("button", { name: "Save" }));
    await expectRefused(url());
    expect(screen.getByText("· Modified")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "More ways to save" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Save as new" }),
    );
    await expectRefused(url());
    expect(
      screen.getAllByRole("button", { name: /^Create user/ }),
    ).toHaveLength(1);
  });

  test("the message goes away once a URL is typed, and saving works then", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await expectRefused(url());

    await user.type(url(), " ");
    expect(screen.getByText(MESSAGE)).toBeDefined();
    await user.type(url(), "h");

    await waitFor(() => expect(screen.queryByText(MESSAGE)).toBeNull());
    expect(announcement()).toBeNull();
    expect(url().getAttribute("aria-invalid")).toBeNull();
    await saveAs(user, "Users", "plain");
    expect(templateButton("Users")).toBeDefined();
  });

  test("the message also goes away after an earlier Send", async () => {
    const { user, url, send } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.click(send());
    await user.click(screen.getByRole("button", { name: "Save" }));
    await expectRefused(url());

    await user.type(url(), "https://api.example.com/users");

    await waitFor(() => expect(screen.queryByText(MESSAGE)).toBeNull());
    expect(url().getAttribute("aria-invalid")).toBeNull();
  });

  test("saves a URL that Send would refuse, and a body with invalid JSON", async () => {
    const { user, url, method, tab } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "not a url yet");
    await user.selectOptions(method(), "POST");
    await user.click(tab("Body"));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Body type" }),
      "json",
    );
    await user.type(screen.getByRole("textbox", { name: "Body" }), "{{");

    await saveAs(user, "Unfinished", "plain");

    expect(templateButton("Unfinished")).toBeDefined();
  });

  test("a template saved before the rule still loads", async () => {
    const services = fakeTemplateServices();
    const store = await openTemplateStore(services.factory);
    if (!store.ok) throw new Error("The store did not open.");
    await store.value.create(
      makePlainTemplate({
        name: "Old",
        request: makeRequest({ url: "", method: "DELETE" }),
      }),
    );
    store.value.close();
    const { user, url, method } = renderPlayground(services);

    await user.click(await screen.findByRole("button", { name: /^Old/ }));

    expect(url().value).toBe("");
    expect(method().value).toBe("DELETE");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await expectRefused(url());
  });
});

describe("Loading templates (FR-03)", () => {
  test("fills the editor, keeps it editable, and opens the Body tab", async () => {
    const { user, url, method, executor } = await savedThenReloaded("plain");

    await user.click(templateButton("Create user"));

    expect(url().value).toBe("https://api.example.com/users");
    expect(method().value).toBe("POST");
    expect(
      screen.getByRole("tab", { name: /^Body/ }).getAttribute("aria-selected"),
    ).toBe("true");
    expect(
      screen.getByRole<HTMLTextAreaElement>("textbox", {
        name: "Body",
      }).value,
    ).toBe('{"name":"Ada"}');
    expect(executor).not.toHaveBeenCalled();

    await user.clear(url());
    await user.type(url(), "https://api.example.com/other");
    expect(url().value).toBe("https://api.example.com/other");
  });

  test("marks edits as Modified and clears the marker on Save", async () => {
    const { user, url } = await savedThenReloaded("plain");
    await user.click(templateButton("Create user"));
    expect(screen.queryByText("· Modified")).toBeNull();

    await user.type(url(), "/1");
    expect(screen.getByText("· Modified")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByText("· Modified")).toBeNull());
  });

  test("sends the loaded values", async () => {
    const { user, send, calls } = await savedThenReloaded("plain");
    await user.click(templateButton("Create user"));

    await user.click(send());

    expect(calls[0]?.request).toMatchObject({
      url: "https://api.example.com/users",
      method: "POST",
      body: { type: "json", content: '{"name":"Ada"}' },
    });
  });
});

describe("Editing after a template is loaded or saved (FR-03, FR-04)", () => {
  test("sends the edited values after loading", async () => {
    const { user, url, method, send, calls } = await savedThenReloaded("plain");
    await user.click(templateButton("Create user"));

    await user.selectOptions(method(), "PUT");
    await user.type(url(), "/1");
    await user.click(send());

    expect(calls[0]?.request).toMatchObject({
      url: "https://api.example.com/users/1",
      method: "PUT",
    });
  });

  test("sends the edited values after saving", async () => {
    const { user, url, send, calls } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Users", "plain");

    await user.type(url(), "/1");
    expect(screen.getByText("· Modified")).toBeDefined();
    await user.click(send());

    expect(calls[0]?.request.url).toBe("https://api.example.com/users/1");
  });

  test("leaves no rows behind when the next template has fewer", async () => {
    const { user, url, send, calls } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/plain");
    await saveAs(user, "No rows", "plain");
    await user.click(screen.getByRole("button", { name: "Add parameter" }));
    await user.type(
      screen.getByRole("textbox", { name: "Parameter 1 name" }),
      "page",
    );
    await saveAs(user, "One row", "plain", "Save as new");

    await user.click(templateButton("No rows"));
    await screen.findByText("No parameters added.");
    await user.click(send());

    expect(calls[0]?.request.params).toEqual([]);
  });
});

describe("Working on while a save is still running (FR-03)", () => {
  const loadedName = () =>
    screen.queryByText("Template:")?.closest("p")?.textContent;

  /** Saves "First" and "Second", and leaves "Second" loaded. */
  async function twoTemplates() {
    const { hold, release, services } = holdableTemplateServices();
    const playground = renderPlayground(services);
    const { user, url } = playground;
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/first");
    await saveAs(user, "First", "plain");
    await user.clear(url());
    await user.type(url(), "https://api.example.com/second");
    await saveAs(user, "Second", "plain", "Save as new");
    return { ...playground, hold, release };
  }

  async function finishSave(release: () => void) {
    release();
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Saving…" })).toBeNull(),
    );
  }

  test("keeps an edit made meanwhile, marked as Modified and not stored", async () => {
    const { user, url, hold, release } = await twoTemplates();
    await user.type(url(), "/saved");
    hold();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.type(url(), "/later");

    await finishSave(release);

    expect(url().value).toBe("https://api.example.com/second/saved/later");
    expect(screen.getByText("· Modified")).toBeDefined();
    await user.click(templateButton("Second"));
    await replaceEdits(user);
    await waitFor(() =>
      expect(url().value).toBe("https://api.example.com/second/saved"),
    );
  });

  test("keeps the template that was loaded meanwhile", async () => {
    const { user, url, hold, release } = await twoTemplates();
    await user.type(url(), "/saved");
    hold();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(templateButton("First"));
    await replaceEdits(user);
    await waitFor(() =>
      expect(url().value).toBe("https://api.example.com/first"),
    );

    await finishSave(release);

    expect(loadedName()).toBe("Template: First");
    expect(url().value).toBe("https://api.example.com/first");
  });

  test("does not attach a new template when another was loaded meanwhile", async () => {
    const { user, url, hold, release } = await twoTemplates();
    hold();
    const dialog = await openSaveDialog(user, "Save as new");
    await fillSaveDialog(user, dialog, "Third", "plain");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(templateButton("First"));
    await waitFor(() =>
      expect(url().value).toBe("https://api.example.com/first"),
    );

    release();
    await screen.findByRole("button", { name: /^Third/ });

    expect(loadedName()).toBe("Template: First");
  });

  test("stays detached from a template that was locked meanwhile", async () => {
    const { hold, release, services } = holdableTemplateServices();
    const { user, url } = renderPlayground(services);
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Secret", { passphrase: PASSPHRASE });
    hold();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Lock Secret" }));

    await finishSave(release);

    expect(loadedName()).toBeUndefined();
    expect(url().value).toBe("https://api.example.com/users");
  });

  test("keeps rows added meanwhile, and they stay editable", async () => {
    const { user, hold, release, send, calls } = await twoTemplates();
    hold();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Add parameter" }));
    const name = () =>
      screen.getByRole("textbox", { name: "Parameter 1 name" });
    await user.type(name(), "pa");

    await finishSave(release);
    await user.type(name(), "ge");
    expect(screen.getByText("· Modified")).toBeDefined();
    await user.click(send());

    expect(calls[0]?.request.params).toEqual([
      { key: "page", value: "", enabled: true },
    ]);
  });
});

describe("Encrypted templates after a reload (FR-03)", () => {
  test("asks for the passphrase and rejects a wrong one", async () => {
    const { user, url } = await savedThenReloaded({ passphrase: PASSPHRASE });
    expect(templateButton("Create user").textContent).toContain("Locked");

    await user.click(templateButton("Create user"));
    const dialog = await screen.findByRole("dialog", {
      name: "Unlock “Create user”",
    });
    await user.type(
      within(dialog).getByLabelText("Passphrase"),
      "wrong passphrase",
    );
    await user.click(within(dialog).getByRole("button", { name: "Unlock" }));

    expect(
      await within(dialog).findByText(
        "The passphrase is wrong, or the template data is damaged.",
      ),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(url().value).toBe("");
    expect(templateButton("Create user").textContent).toContain("Locked");
  });

  test("unlocks, loads, and locks again", async () => {
    const { user, url } = await savedThenReloaded({ passphrase: PASSPHRASE });

    await user.click(templateButton("Create user"));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText("Passphrase"), PASSPHRASE);
    await user.click(within(dialog).getByRole("button", { name: "Unlock" }));

    await waitFor(() =>
      expect(url().value).toBe("https://api.example.com/users"),
    );
    expect(templateButton("Create user").textContent).toContain("Unlocked");

    await user.click(screen.getByRole("button", { name: "Lock Create user" }));

    expect(templateButton("Create user").textContent).toContain("Locked");
    expect(screen.queryByText("Template:")).toBeNull();
  });
});

describe("Renaming and deleting templates (FR-03)", () => {
  test("renames in place and returns focus to Rename", async () => {
    const { user } = await savedThenReloaded("plain");

    await user.click(
      screen.getByRole("button", { name: "Rename Create user" }),
    );
    const input = screen.getByRole("textbox", {
      name: "New name for Create user",
    });
    await user.clear(input);
    await user.type(input, "Add user{Enter}");

    const rename = await screen.findByRole("button", {
      name: "Rename Add user",
    });
    expect(document.activeElement).toBe(rename);
  });

  test("Escape cancels a rename", async () => {
    const { user } = await savedThenReloaded("plain");

    await user.click(
      screen.getByRole("button", { name: "Rename Create user" }),
    );
    await user.keyboard("x{Escape}");

    expect(templateButton("Create user")).toBeDefined();
  });

  test("deletes only after confirmation", async () => {
    const { user } = await savedThenReloaded("plain");
    await user.click(templateButton("Create user"));

    await user.click(
      screen.getByRole("button", { name: "Delete Create user" }),
    );
    let dialog = await screen.findByRole("alertdialog", {
      name: "Delete “Create user”?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(templateButton("Create user")).toBeDefined();

    await user.click(
      screen.getByRole("button", { name: "Delete Create user" }),
    );
    dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText(EMPTY_LIST)).toBeDefined();
    expect(screen.queryByText("Template:")).toBeNull();
  });
});

describe("Focus after a refused template action (FR-03, NFR-06)", () => {
  /** An alert as well, because focusing a field that already has focus announces nothing. */
  async function expectFocusedWithMessage(field: HTMLElement, message: string) {
    await waitFor(() => expect(document.activeElement).toBe(field));
    const description = document.getElementById(
      field.getAttribute("aria-describedby") ?? "",
    );
    expect(description?.textContent).toBe(message);
    expect(description?.getAttribute("role")).toBe("alert");
  }

  test("a taken name in the save dialog", async () => {
    const { user, url } = await savedThenReloaded("plain");
    await user.type(url(), "https://api.example.com/users");
    const dialog = await openSaveDialog(user);
    await fillSaveDialog(user, dialog, "create user", "plain");
    await within(dialog).findByText(
      "A template with this name already exists.",
    );

    await expectFocusedWithMessage(
      within(dialog).getByRole("textbox", { name: "Name" }),
      "A template with this name already exists.",
    );
  });

  test.each([
    ["no passphrase", "", "Enter the passphrase."],
    [
      "a wrong passphrase",
      "wrong passphrase",
      "The passphrase is wrong, or the template data is damaged.",
    ],
  ])("%s in the unlock dialog", async (_label, passphrase, message) => {
    const { user } = await savedThenReloaded({ passphrase: PASSPHRASE });
    await user.click(templateButton("Create user"));
    const dialog = await screen.findByRole("dialog");
    const field = within(dialog).getByLabelText("Passphrase");
    if (passphrase) await user.type(field, passphrase);
    await user.click(within(dialog).getByRole("button", { name: "Unlock" }));
    await within(dialog).findByText(message);

    await expectFocusedWithMessage(field, message);
  });

  test.each([
    ["an empty name", "", "Enter a name for the template."],
    [
      "a taken name",
      "create user",
      "A template with this name already exists.",
    ],
  ])("%s while renaming", async (_label, name, message) => {
    const { user, url } = await savedThenReloaded("plain");
    await user.type(url(), "https://api.example.com/other");
    await saveAs(user, "Other", "plain");
    await user.click(screen.getByRole("button", { name: "Rename Other" }));
    const field = screen.getByRole("textbox", { name: "New name for Other" });
    await user.clear(field);
    if (name) await user.type(field, name);
    await user.click(screen.getByRole("button", { name: "Save name" }));
    await screen.findByText(message);

    await expectFocusedWithMessage(field, message);
  });
});

describe("Focus after a template dialog or button is gone (FR-03, NFR-06)", () => {
  async function expectFocusOn(element: () => HTMLElement) {
    await waitFor(() => expect(document.activeElement).toBe(element()));
  }
  const button = (name: string) => () => screen.getByRole("button", { name });
  const item = () => templateButton("Create user");

  test.each([
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
    ["Cancel", (user: UserEvent) => user.click(button("Cancel")())],
    ["Close", (user: UserEvent) => user.click(button("Close")())],
  ])("the save dialog returns it to Save after %s", async (_name, close) => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await openSaveDialog(user);

    await close(user);

    await expectFocusOn(button("Save"));
  });

  test("saving returns it to the button that opened the dialog", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");

    await saveAs(user, "Users", "plain");
    await expectFocusOn(button("Save"));

    await saveAs(user, "Copy", "plain", "Save as new");
    await expectFocusOn(button("More ways to save"));
  });

  test("the unlock dialog returns it to the template, also after unlocking", async () => {
    const { user } = await savedThenReloaded({ passphrase: PASSPHRASE });
    await user.click(item());
    await screen.findByRole("dialog");
    await user.keyboard("{Escape}");
    await expectFocusOn(item);

    await user.click(item());
    const dialog = await screen.findByRole("dialog");
    await user.type(
      within(dialog).getByLabelText("Passphrase"),
      `${PASSPHRASE}{Enter}`,
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expectFocusOn(item);
  });

  test("Lock moves it to the template", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(EMPTY_LIST);
    await user.type(url(), "https://api.example.com/users");
    await saveAs(user, "Create user", { passphrase: PASSPHRASE });

    await user.click(button("Lock Create user")());

    await expectFocusOn(item);
  });

  test("a cancelled delete returns it to Delete, a confirmed one to the Templates tab", async () => {
    const { user } = await savedThenReloaded("plain");
    await user.click(button("Delete Create user")());
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await expectFocusOn(button("Delete Create user"));

    await user.click(button("Delete Create user")());
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    await screen.findByText(EMPTY_LIST);
    await expectFocusOn(() => screen.getByRole("tab", { name: "Templates" }));
  });

  test("deleting damaged records moves it to the Templates tab", async () => {
    const services = fakeTemplateServices();
    await putDamagedRecord(services.factory);
    const { user } = renderPlayground(services);

    await user.click(
      await screen.findByRole("button", { name: "Delete damaged records" }),
    );

    await screen.findByText(EMPTY_LIST);
    await expectFocusOn(() => screen.getByRole("tab", { name: "Templates" }));
  });
});

describe("Template storage problems (FR-03)", () => {
  test("says why saving is not possible on a page without HTTPS", async () => {
    const { user, url } = renderPlayground({
      openStore: () => Promise.resolve(templateFailure("INSECURE_PAGE")),
      iterations: 1,
    });
    await screen.findByText(/^Saved templates need a secure page/);
    await user.type(url(), "https://api.example.com/users");

    const dialog = await openSaveDialog(user);
    await fillSaveDialog(user, dialog, "Users", "plain");

    expect((await within(dialog).findByRole("alert")).textContent).toContain(
      "Saved templates need a secure page",
    );
  });

  test("explains when storage is unavailable", async () => {
    renderPlayground({
      openStore: () => Promise.resolve(templateFailure("STORAGE_UNAVAILABLE")),
      iterations: 1,
    });

    expect(
      await screen.findByText(
        "Saved templates are not available in this browser. Private browsing or blocked site data can cause this.",
      ),
    ).toBeDefined();
  });
});
