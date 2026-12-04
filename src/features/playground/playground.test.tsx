import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { HTTP_METHODS } from "@/domain/request/schema";
import { failureResult, responseResult } from "@/execution/contract/result";
import { controllableExecutor } from "@/test/fake-executor";
import { fakeTemplateServices } from "@/test/template-services";
import { makeResponse } from "@/test/fixtures/responses";
import { Playground } from "./playground";

function renderPlayground() {
  const user = userEvent.setup();
  const fake = controllableExecutor();
  render(
    <Playground
      executor={fake.executor}
      templateServices={fakeTemplateServices()}
    />,
  );
  return {
    user,
    ...fake,
    method: () =>
      screen.getByRole<HTMLSelectElement>("combobox", { name: "Method" }),
    url: () => screen.getByRole<HTMLInputElement>("textbox", { name: "URL" }),
    button: (name: "Send" | "Cancel") => screen.getByRole("button", { name }),
    status: () => screen.getByRole("status"),
  };
}

describe("Playground request bar (FR-01, FR-02)", () => {
  test("renders labelled controls with every supported method", () => {
    const { method, url, button, status } = renderPlayground();

    expect(Array.from(method().options, (option) => option.value)).toEqual([
      ...HTTP_METHODS,
    ]);
    expect(method().value).toBe("GET");
    expect(url().value).toBe("");
    expect(button("Send")).toBeDefined();
    expect(status().textContent).toBe("Send a request to see the response.");
  });

  test("shows the URL error next to the field and sends nothing", async () => {
    const { user, url, button, executor } = renderPlayground();

    await user.click(button("Send"));

    const error = screen.getByText("Enter a URL.");
    expect(url().getAttribute("aria-invalid")).toBe("true");
    expect(url().getAttribute("aria-describedby")).toBe(error.id);
    expect(executor).not.toHaveBeenCalled();
  });

  test("clears the URL error once the URL becomes valid", async () => {
    const { user, url, button } = renderPlayground();

    await user.type(url(), "not a url");
    await user.click(button("Send"));
    expect(
      screen.getByText("Enter a full URL, including http:// or https://."),
    ).toBeDefined();

    await user.clear(url());
    await user.type(url(), "https://api.example.com");

    expect(screen.queryByText(/Enter a full URL/)).toBeNull();
    expect(url().hasAttribute("aria-invalid")).toBe(false);
  });

  test("shows the final URL only when it differs from the typed one", async () => {
    const { user, url } = renderPlayground();
    const finalUrl = () => screen.queryByText(/^Final URL:/)?.textContent;
    expect(finalUrl()).toBeUndefined();

    await user.type(url(), "https://api.example.com");
    expect(finalUrl()).toBeUndefined();

    await user.type(url(), "/items?page=2");
    expect(finalUrl()).toBeUndefined();

    await user.type(url(), "&q=a b");
    expect(finalUrl()).toBe(
      "Final URL: https://api.example.com/items?page=2&q=a%20b",
    );
  });
});

describe("Playground execution (FR-04, FR-07)", () => {
  test("sends the configured request and shows the response", async () => {
    const { user, method, url, button, status, executor, calls } =
      renderPlayground();

    await user.selectOptions(method(), "DELETE");
    await user.type(url(), "https://api.example.com/items/1");
    await user.click(button("Send"));

    expect(executor).toHaveBeenCalledTimes(1);
    expect(calls[0].request).toMatchObject({
      url: "https://api.example.com/items/1",
      method: "DELETE",
      strategy: "browser",
    });
    expect(status().textContent).toBe("Sending request…");
    expect(button("Cancel")).toBeDefined();

    await act(async () =>
      calls[0].settle(
        responseResult(makeResponse({ status: 404, statusText: "Not Found" })),
      ),
    );

    expect(status().textContent).toContain("HTTP error: 404 Not Found");
    expect(button("Send")).toBeDefined();
  });

  test("shows an execution failure and allows sending again", async () => {
    const { user, url, button, status, calls } = renderPlayground();

    await user.type(url(), "https://api.example.com");
    await user.click(button("Send"));
    await act(async () =>
      calls[0].settle(failureResult("NETWORK_ERROR", "browser")),
    );

    expect(status().textContent).toContain("Request failed:");
    expect(status().textContent).toContain("(NETWORK_ERROR)");
    expect(button("Send")).toBeDefined();
  });

  test("Cancel aborts the request, shows it as cancelled, and does not resubmit", async () => {
    const { user, url, button, status, executor, calls } = renderPlayground();

    await user.type(url(), "https://api.example.com");
    await user.click(button("Send"));
    await user.click(button("Cancel"));

    expect(calls[0].signal.aborted).toBe(true);
    expect(status().textContent).toBe("Request cancelled.");
    expect(button("Send")).toBeDefined();
    expect(executor).toHaveBeenCalledTimes(1);

    await act(async () => calls[0].settle(responseResult(makeResponse())));
    expect(status().textContent).toBe("Request cancelled.");
  });
});

describe("The last response while the next request runs (FR-04, FR-07, ADR-041)", () => {
  const textResponse = (rawBody: string) =>
    makeResponse({ bodyClass: "text", contentType: "text/plain", rawBody });

  async function withResponse() {
    const playground = renderPlayground();
    const { user, url, button, calls } = playground;
    await user.type(url(), "https://api.example.com");
    await user.click(button("Send"));
    await act(async () =>
      calls[0].settle(responseResult(textResponse("first"))),
    );
    return playground;
  }
  const marker = () => screen.queryByText("Previous response");

  test("keeps it, marked as previous, until the new one arrives", async () => {
    const { user, button, status, calls } = await withResponse();
    expect(marker()).toBeNull();

    await user.click(button("Send"));

    expect(status().textContent).toBe("Sending request…");
    expect(marker()).not.toBeNull();
    const body = screen.getByText("first");

    await act(async () =>
      calls[1].settle(responseResult(textResponse("second"))),
    );

    expect(marker()).toBeNull();
    expect(screen.queryByText("first")).toBeNull();
    // The same element, so its scroll position survives too.
    expect(screen.getByText("second")).toBe(body);
  });

  test("a failure replaces it", async () => {
    const { user, button, status, calls } = await withResponse();
    await user.click(button("Send"));
    expect(screen.getByText("first")).toBeDefined();
    await act(async () => calls[1].settle(failureResult("TIMEOUT", "browser")));

    expect(status().textContent).toContain("(TIMEOUT)");
    expect(screen.queryByText("first")).toBeNull();

    await user.click(button("Send"));
    expect(screen.queryByText("first")).toBeNull();
  });

  test("Cancel keeps it and says that the request was cancelled", async () => {
    const { user, button, status } = await withResponse();
    await user.click(button("Send"));
    await user.click(button("Cancel"));

    expect(status().textContent).toBe("Request cancelled.");
    expect(marker()).not.toBeNull();
    expect(screen.getByText("first")).toBeDefined();

    await user.click(button("Send"));
    expect(screen.getByText("first")).toBeDefined();
  });
});

describe("Sending with the keyboard shortcut (FR-04, NFR-06)", () => {
  test.each(["Control", "Meta"])(
    "%s+Enter sends from the body",
    async (key) => {
      const { user, method, url, calls } = renderPlayground();
      await user.selectOptions(method(), "POST");
      await user.type(url(), "https://api.example.com");
      await user.click(screen.getByRole("tab", { name: /^Body/ }));
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Body type" }),
        "text",
      );
      await user.type(screen.getByRole("textbox", { name: "Body" }), "hello");

      await user.keyboard(`{${key}>}{Enter}{/${key}}`);

      expect(calls).toHaveLength(1);
      expect(calls[0].request.body.content).toBe("hello");
    },
  );

  test("sends once from the URL field, and does not press a focused button", async () => {
    const { user, url, calls } = renderPlayground();
    await user.type(url(), "https://api.example.com");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(calls).toHaveLength(1);
    await act(async () => calls[0].settle(responseResult(makeResponse())));

    screen.getByRole("button", { name: "Add parameter" }).focus();
    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(calls).toHaveLength(2);
    expect(screen.getByText("No parameters added.")).toBeDefined();
  });

  test("sends from the strategy select below the form", async () => {
    const { user, url, calls } = renderPlayground();
    await user.type(url(), "https://api.example.com");
    screen.getByRole("combobox", { name: "Send from" }).focus();

    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(calls).toHaveLength(1);
  });

  test("does not cancel a running request", async () => {
    const { user, url, button, calls } = renderPlayground();
    await user.type(url(), "https://api.example.com");
    await user.click(button("Send"));

    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(false);
  });

  test("does nothing in the save dialog", async () => {
    const { user, url, executor } = renderPlayground();
    await screen.findByText(/^No saved templates yet/);
    await user.type(url(), "https://api.example.com");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(await screen.findByRole("textbox", { name: "Name" }));

    await user.keyboard("{Control>}{Enter}{/Control}");

    expect(executor).not.toHaveBeenCalled();
  });
});

describe("Playground keyboard use (NFR-06)", () => {
  test("moves through the templates and history panel, Save, cURL, New request, method, URL, Send, tabs, and strategy in order", async () => {
    const { user, method, url, button } = renderPlayground();
    await screen.findByText(/^No saved templates yet/);

    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Templates" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /^Show/ }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("tabpanel", { name: "Templates" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Save" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "cURL" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "New request" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(method());
    await user.tab();
    expect(document.activeElement).toBe(url());
    await user.tab();
    expect(document.activeElement).toBe(button("Send"));
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Params" }),
    );
    await user.tab();
    // The tab's panel, which the keyboard can scroll.
    expect(document.activeElement).toBe(
      screen.getByRole("tabpanel", { name: "Params" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Add parameter" }),
    );
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole("combobox", { name: "Send from" }),
    );
  });

  test("announces why a request was not sent, again on every try, until it is fixed", async () => {
    const { user, url, executor } = renderPlayground();
    const announcement = () => screen.queryByText(/^Request not sent\./);

    await user.type(url(), "{Enter}");
    const first = await screen.findByText("Request not sent. Enter a URL.");
    expect(first.parentElement?.getAttribute("aria-live")).toBe("assertive");

    await user.keyboard("{Enter}");
    await waitFor(() => expect(announcement()).not.toBe(first));
    expect(announcement()?.textContent).toBe("Request not sent. Enter a URL.");

    await user.type(url(), "https://api.example.com");
    await waitFor(() => expect(announcement()).toBeNull());
    await user.keyboard("{Enter}");
    await waitFor(() => expect(executor).toHaveBeenCalledTimes(1));
    expect(announcement()).toBeNull();
  });

  test("the divider comes after the editor and before the response", () => {
    renderPlayground();
    const divider = screen.getByRole("separator", {
      name: "Request editor width",
    });
    const isBefore = (a: Element, b: Element) =>
      (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

    expect(
      isBefore(screen.getByRole("form", { name: "Request" }), divider),
    ).toBe(true);
    expect(
      isBefore(divider, screen.getByRole("region", { name: "Response" })),
    ).toBe(true);
  });

  test("Enter in the URL field sends the request", async () => {
    const { user, url, executor } = renderPlayground();

    await user.type(url(), "https://api.example.com{Enter}");

    expect(executor).toHaveBeenCalledTimes(1);
  });

  test("focus stays on the action button when Send becomes Cancel and back", async () => {
    const { user, url, button, calls } = renderPlayground();

    await user.type(url(), "https://api.example.com");
    await user.tab();
    await user.keyboard("{Enter}");

    expect(document.activeElement).toBe(button("Cancel"));

    await user.keyboard("{Enter}");

    expect(calls[0].signal.aborted).toBe(true);
    expect(document.activeElement).toBe(button("Send"));
    expect(calls).toHaveLength(1);
  });
});
