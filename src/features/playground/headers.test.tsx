import { screen, waitFor } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { renderPlayground } from "./test-utils";

describe("Headers tab (FR-01)", () => {
  test("header rows are sent to the executor", async () => {
    const { user, tab, calls, sendTo, addHeader } = renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.keyboard("Accept");
    await user.type(
      screen.getByRole("textbox", { name: "Header 1 value" }),
      "application/json",
    );

    await sendTo();

    expect(calls[0].request.headers).toEqual([
      { key: "Accept", value: "application/json", enabled: true },
    ]);
  });

  test("an invalid header name blocks Send, switches to Headers, and focuses the field", async () => {
    const { user, tab, executor, sendTo, addHeader } = renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.keyboard("Bad Name");
    await user.click(tab("Params"));

    await sendTo();

    expect(executor).not.toHaveBeenCalled();
    expect(tab("Headers").getAttribute("aria-selected")).toBe("true");
    expect(tab("Headers").textContent).toContain("(has errors)");

    const name = screen.getByRole("textbox", { name: "Header 1 name" });
    const error = screen.getByText('"Bad Name" is not a valid header name.');
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(name.getAttribute("aria-describedby")).toContain(error.id);
    await waitFor(() => expect(document.activeElement).toBe(name));
  });

  test("a forbidden header shows a warning but does not block Send", async () => {
    const { user, tab, executor, sendTo, addHeader } = renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.keyboard("Cookie");

    const warning = screen.getByText(
      /Browsers don't let web pages set "Cookie"/,
    );
    expect(
      screen
        .getByRole("textbox", { name: "Header 1 name" })
        .getAttribute("aria-describedby"),
    ).toBe(warning.id);

    await sendTo();

    expect(executor).toHaveBeenCalledTimes(1);
  });

  test("the warnings follow the selected strategy", async () => {
    const { user, tab, strategy, executor, sendTo, addHeader } =
      renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.keyboard("Cookie");
    await addHeader();
    await user.keyboard("Host");
    expect(
      screen.getAllByText(/Browsers don't let web pages set/),
    ).toHaveLength(2);

    await user.selectOptions(strategy(), "proxy");

    expect(screen.queryByText(/Browsers don't let web pages set/)).toBeNull();
    const warning = screen.getByText(/The proxy doesn't forward "Host"/);
    expect(
      screen
        .getByRole("textbox", { name: "Header 2 name" })
        .getAttribute("aria-describedby"),
    ).toBe(warning.id);
    expect(screen.queryByText(/doesn't forward "Cookie"/)).toBeNull();

    await sendTo();

    expect(executor).toHaveBeenCalledTimes(1);
  });

  test("a disabled forbidden header shows no warning", async () => {
    const { user, tab, addHeader } = renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.keyboard("Cookie");
    await user.click(screen.getByRole("checkbox", { name: "Enable header 1" }));

    expect(screen.queryByText(/Browsers don't let web pages set/)).toBeNull();
  });
});

describe("Add header menu (FR-01)", () => {
  function menuButton() {
    return screen.getByRole("button", { name: "Add header" });
  }

  function field(name: string) {
    return screen.getByRole<HTMLInputElement>("textbox", { name });
  }

  test("Custom header adds an empty row with focus on its name, also from the keyboard", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Headers"));
    menuButton().focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{Enter}");

    const name = field("Header 1 name");
    await waitFor(() => expect(document.activeElement).toBe(name));
    expect(name.value).toBe("");
    expect(field("Header 1 value").value).toBe("");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  test("a common header with a usual value fills it in, selected, so typing replaces it", async () => {
    const { user, tab, calls, sendTo } = renderPlayground();
    await user.click(tab("Headers"));
    await user.click(menuButton());
    await user.click(await screen.findByRole("menuitem", { name: "Accept" }));

    const value = field("Header 1 value");
    await waitFor(() => expect(document.activeElement).toBe(value));
    expect(field("Header 1 name").value).toBe("Accept");
    expect(value.value).toBe("application/json");
    expect(value.selectionStart).toBe(0);
    expect(value.selectionEnd).toBe("application/json".length);

    await user.keyboard("text/csv");
    await sendTo();

    expect(calls[0].request.headers).toEqual([
      { key: "Accept", value: "text/csv", enabled: true },
    ]);
  });

  test("a common header without a usual value leaves it empty, with an example", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Headers"));
    await user.click(menuButton());
    await user.click(
      await screen.findByRole("menuitem", { name: "If-None-Match" }),
    );

    const value = field("Header 1 value");
    await waitFor(() => expect(document.activeElement).toBe(value));
    expect(value.value).toBe("");
    expect(value.placeholder).toBe('"33a64df5"');
  });

  test("each common header says what it does", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Headers"));
    await user.click(menuButton());

    const item = await screen.findByRole("menuitem", { name: "Content-Type" });
    const description = document.getElementById(
      item.getAttribute("aria-describedby") ?? "",
    );
    expect(description?.textContent).toMatch(/Replaces the type from the Body/);
  });

  test("the Authorization item opens the Auth tab and moves focus there", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Headers"));
    await user.click(menuButton());
    await user.click(
      await screen.findByRole("menuitem", {
        name: "Authorization: use the Auth tab",
      }),
    );

    await waitFor(() => expect(document.activeElement).toBe(tab("Auth")));
    expect(tab("Auth").getAttribute("aria-selected")).toBe("true");
    expect(
      screen.getByRole("combobox", { name: "Authentication type" }),
    ).toBeDefined();
  });

  test("Escape closes the menu without a row and returns focus to the button", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Headers"));
    await user.click(menuButton());
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");

    await waitFor(() => expect(document.activeElement).toBe(menuButton()));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByText("No headers added.")).toBeDefined();
  });

  test("removing a row moves focus to the menu button", async () => {
    const { user, tab, addHeader } = renderPlayground();
    await user.click(tab("Headers"));
    await addHeader();
    await user.click(screen.getByRole("button", { name: "Remove header 1" }));

    expect(document.activeElement).toBe(menuButton());
  });
});
