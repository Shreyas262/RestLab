import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { findAccessibilityProblems } from "@/test/axe";
import { makeRequest } from "@/test/fixtures/requests";
import { makePlainTemplate } from "@/test/fixtures/templates";
import { navigation } from "@/test/next-navigation";
import { fakeTemplateServices } from "@/test/template-services";
import { NOTICE_MS } from "./components/editor-source";
import { renderPlayground } from "./test-utils";

const USERS_URL = "https://api.example.com/users";
const QUESTION = "Replace your unsaved edits?";

const question = () => screen.queryByRole("alertdialog", { name: QUESTION });
const answer = (name: "Replace" | "Keep my edits") =>
  within(screen.getByRole("alertdialog", { name: QUESTION })).getByRole(
    "button",
    { name },
  );
const newRequest = () => screen.getByRole("button", { name: "New request" });
const usersTemplate = () => screen.findByRole("button", { name: /^Users/ });
/** What the title strip says is in the editor, without the notice beside it. */
const source = () =>
  within(screen.getByRole("region", { name: "Request" })).getByText(
    (_text, element) =>
      element?.tagName === "P" &&
      /^(New request|Template:|Sample:)/.test(element.textContent ?? ""),
  ).textContent;

async function renderWithTemplate() {
  const services = fakeTemplateServices();
  const store = await services.openStore();
  if (!store.ok) throw new Error("The store did not open.");
  await store.value.create(
    makePlainTemplate({
      name: "Users",
      request: makeRequest({ url: USERS_URL }),
    }),
  );
  const playground = renderPlayground(services);
  await usersTemplate();
  return playground;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("What the editor holds (FR-03)", () => {
  test("a new request, then one that is not saved", async () => {
    const { user, url } = renderPlayground();
    expect(source()).toBe("New request");

    await user.type(url(), "h");

    expect(source()).toBe("New request · Not saved");
  });

  test("a template, also when the editor was empty, with a short confirmation", async () => {
    const { user, url } = await renderWithTemplate();

    await user.click(await usersTemplate());

    const notice = await screen.findByText("Template loaded into the editor");
    expect(notice.closest("[aria-live=polite]")).not.toBeNull();
    expect(source()).toBe("Template: Users");
    expect(question()).toBeNull();

    await user.type(url(), "/1");
    expect(source()).toBe("Template: Users · Modified");
  });

  test("a sample", async () => {
    navigation.searchParams = new URLSearchParams({ sample: "httpbin" });
    renderPlayground();

    expect(
      await screen.findByText("Sample loaded into the editor"),
    ).toBeDefined();
    expect(source()).toBe("Sample: httpbin");
  });

  test("the confirmation goes away by itself", async () => {
    const { user } = renderPlayground();
    await user.click(newRequest());
    const notice = () => screen.queryByText("Started a new request");
    expect(notice()).not.toBeNull();
    vi.useFakeTimers();
    act(() => newRequest().click());
    await act(async () => {});

    act(() => vi.advanceTimersByTime(NOTICE_MS - 1));
    expect(notice()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(notice()).toBeNull();
  });
});

describe("Leaving the page with unsaved edits (FR-03)", () => {
  /** True when the page asks the browser to warn. */
  const warns = () => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  test("warns only while there are unsaved edits", async () => {
    const { user, url } = await renderWithTemplate();
    expect(warns()).toBe(false);

    await user.click(await usersTemplate());
    await waitFor(() => expect(url().value).toBe(USERS_URL));
    expect(warns()).toBe(false);

    await user.type(url(), "/1");
    expect(warns()).toBe(true);

    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(source()).toBe("Template: Users"));
    expect(warns()).toBe(false);
  });

  test("stops when the playground is gone", async () => {
    const { user, url, unmount } = renderPlayground();
    await user.type(url(), "h");
    expect(warns()).toBe(true);

    unmount();

    expect(warns()).toBe(false);
  });
});

describe("Replacing unsaved edits (FR-03, FR-09)", () => {
  test("New request asks, and Keep my edits changes nothing", async () => {
    const { user, url } = renderPlayground();
    await user.type(url(), USERS_URL);

    await user.click(newRequest());
    expect(await findAccessibilityProblems()).toEqual([]);
    await user.click(answer("Keep my edits"));

    await waitFor(() => expect(question()).toBeNull());
    expect(url().value).toBe(USERS_URL);
    expect(source()).toBe("New request · Not saved");
    expect(document.activeElement).toBe(newRequest());
  });

  test("New request clears the editor after Replace and moves to the URL", async () => {
    const { user, url, method } = renderPlayground();
    await user.selectOptions(method(), "DELETE");
    await user.type(url(), USERS_URL);
    await user.click(screen.getByRole("button", { name: "Add parameter" }));

    await user.click(newRequest());
    await user.click(answer("Replace"));

    await waitFor(() => expect(url().value).toBe(""));
    expect(method().value).toBe("GET");
    expect(screen.getByText("No parameters added.")).toBeDefined();
    expect(source()).toBe("New request");
    await waitFor(() => expect(document.activeElement).toBe(url()));
  });

  test("New request leaves a template without asking, and Save creates another", async () => {
    const { user, url } = await renderWithTemplate();
    await user.click(await usersTemplate());
    await waitFor(() => expect(url().value).toBe(USERS_URL));

    await user.click(newRequest());

    await waitFor(() => expect(url().value).toBe(""));
    expect(question()).toBeNull();
    await user.type(url(), "https://api.example.com/other");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByRole("dialog", { name: "Save as template" }),
    ).toBeDefined();
  });

  test("loading a template asks and names it", async () => {
    const { user, url } = await renderWithTemplate();
    await user.type(url(), "https://mine.example");

    await user.click(await usersTemplate());
    expect(screen.getByRole("alertdialog").textContent).toContain(
      "Loading the template “Users” replaces them.",
    );
    expect(screen.getByDisplayValue("https://mine.example")).toBeDefined();
    await user.click(answer("Replace"));

    await waitFor(() => expect(url().value).toBe(USERS_URL));
  });

  test("Escape keeps the edits", async () => {
    const { user, url } = await renderWithTemplate();
    await user.type(url(), "https://mine.example");
    await user.click(await usersTemplate());

    await user.keyboard("{Escape}");

    await waitFor(() => expect(question()).toBeNull());
    expect(url().value).toBe("https://mine.example");
  });

  test("a sample asks too, and can be declined", async () => {
    const { user, url } = renderPlayground();
    navigation.searchParams = new URLSearchParams({ sample: "httpbin" });
    // The mocked router does not re-render the page when its state changes; the first edit does.
    await user.type(url(), "h");
    expect((await screen.findByRole("alertdialog")).textContent).toContain(
      "Loading the httpbin sample replaces them.",
    );
    await user.click(answer("Keep my edits"));

    await waitFor(() => expect(question()).toBeNull());
    expect(url().value).toBe("h");
    expect(navigation.replace).toHaveBeenCalled();
  });

  test("a locked template asks first, then for its passphrase, and returns focus to it", async () => {
    const { user, url } = renderPlayground();
    await screen.findByText(/^No saved templates yet/);
    await user.type(url(), USERS_URL);
    await user.click(screen.getByRole("button", { name: "Save" }));
    const save = within(await screen.findByRole("dialog"));
    await user.type(save.getByRole("textbox", { name: "Name" }), "Users");
    await user.click(
      save.getByRole("radio", { name: "Encrypt with a passphrase" }),
    );
    await user.type(save.getByLabelText("Passphrase"), "correct horse");
    await user.type(save.getByLabelText("Confirm passphrase"), "correct horse");
    await user.click(save.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Lock Users" }));
    await user.type(url(), "/edited");

    await user.click(await usersTemplate());
    expect(screen.queryByRole("dialog", { name: /^Unlock/ })).toBeNull();
    await user.click(answer("Replace"));
    const unlock = within(
      await screen.findByRole("dialog", { name: "Unlock “Users”" }),
    );
    await user.type(
      unlock.getByLabelText("Passphrase"),
      "correct horse{Enter}",
    );

    await waitFor(() => expect(url().value).toBe(USERS_URL));
    const item = await usersTemplate();
    await waitFor(() => expect(document.activeElement).toBe(item));
  });

  test("content whose template was deleted counts as unsaved", async () => {
    const { user, url } = await renderWithTemplate();
    await user.click(await usersTemplate());
    await waitFor(() => expect(url().value).toBe(USERS_URL));
    await user.click(screen.getByRole("button", { name: "Delete Users" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() => expect(source()).toBe("New request · Not saved"));

    await user.click(newRequest());

    expect(question()).not.toBeNull();
  });
});
