import { act, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { failureResult, responseResult } from "@/execution/contract/result";
import { makeResponse } from "@/test/fixtures/responses";
import { renderPlayground } from "./test-utils";

const PROMPT = "Send a request to see the response.";
const textResponse = (rawBody: string) =>
  makeResponse({
    bodyClass: "text",
    contentType: "text/plain",
    rawBody,
    sizeBytes: rawBody.length,
  });

const responsePanel = () => screen.getByRole("region", { name: "Response" });
const status = () => within(responsePanel()).getAllByRole("status")[0];
const clearButton = () =>
  screen.queryByRole("button", { name: "Clear response" });
const question = () =>
  screen.queryByRole("alertdialog", { name: "Clear the response?" });
const firstSample = () =>
  within(screen.getByRole("list", { name: "Sample requests" })).getAllByRole(
    "link",
  )[0];

async function withResponse(body = "first") {
  const playground = renderPlayground();
  await playground.sendTo("https://api.example.com/items");
  await act(async () =>
    playground.calls[0]?.settle(responseResult(textResponse(body))),
  );
  return playground;
}

async function openQuestion(user: UserEvent) {
  const button = clearButton();
  if (!button) throw new Error("There is no Clear button.");
  await user.click(button);
  const dialog = await screen.findByRole("alertdialog", {
    name: "Clear the response?",
  });
  expect(dialog.textContent).toContain(
    "It isn't kept anywhere, so you'll have to send the request again to see it.",
  );
  return dialog;
}

describe("Clearing the response (FR-05, NFR-06, ADR-051)", () => {
  test("is offered only once there is something to clear", async () => {
    const { user, sendTo, calls } = renderPlayground();
    expect(clearButton()).toBeNull();

    await sendTo();
    expect(clearButton()).toBeNull();

    await act(async () => calls[0]?.settle(responseResult(textResponse("a"))));
    expect(clearButton()?.textContent).toBe("Clear");

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(clearButton()?.hasAttribute("disabled")).toBe(true);
    await act(async () => calls[1]?.settle(responseResult(textResponse("b"))));
    expect(clearButton()?.hasAttribute("disabled")).toBe(false);
  });

  test.each([
    [
      "Keep it",
      (user: UserEvent, dialog: HTMLElement) =>
        user.click(within(dialog).getByRole("button", { name: "Keep it" })),
    ],
    ["Escape", (user: UserEvent) => user.keyboard("{Escape}")],
  ])(
    "%s keeps the response and returns focus to Clear",
    async (_name, keep) => {
      const { user } = await withResponse();
      const dialog = await openQuestion(user);

      await keep(user, dialog);

      await waitFor(() => expect(question()).toBeNull());
      expect(screen.getByText("first")).toBeDefined();
      await waitFor(() => expect(document.activeElement).toBe(clearButton()));
    },
  );

  test("Clear brings back the empty panel, says so, and moves focus to the first sample", async () => {
    const { user } = await withResponse();
    const dialog = await openQuestion(user);

    await user.click(within(dialog).getByRole("button", { name: "Clear" }));

    await waitFor(() => expect(question()).toBeNull());
    expect(screen.queryByText("first")).toBeNull();
    expect(status().textContent).toBe(`Response cleared.${PROMPT}`);
    expect(clearButton()).toBeNull();
    expect(
      screen.queryByRole("tablist", { name: "Response details" }),
    ).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(firstSample()));
  });

  test("clears a failure too", async () => {
    const { user, sendTo, calls } = renderPlayground();
    await sendTo();
    await act(async () =>
      calls[0]?.settle(failureResult("NETWORK_ERROR", "browser")),
    );

    const dialog = await openQuestion(user);
    await user.click(within(dialog).getByRole("button", { name: "Clear" }));

    await waitFor(() => expect(status().textContent).toContain(PROMPT));
    expect(screen.queryByText(/NETWORK_ERROR/)).toBeNull();
  });

  test("clears the response kept after a Cancel, so the next request shows none", async () => {
    const { user, calls } = await withResponse();
    await user.click(screen.getByRole("button", { name: "Send" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("first")).toBeDefined();

    const dialog = await openQuestion(user);
    await user.click(within(dialog).getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(question()).toBeNull());
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(screen.queryByText("first")).toBeNull();
    expect(screen.queryByText("Previous response")).toBeNull();
    await act(async () => calls[2]?.settle(responseResult(textResponse("x"))));
    expect(screen.getByText("x")).toBeDefined();
  });

  test("leaves the editor and the history as they are", async () => {
    const { user, url, method } = await withResponse();
    await user.selectOptions(method(), "POST");
    const historyTab = screen.getByRole("tab", { name: /^History/ });
    const historyLabel = historyTab.textContent;

    const dialog = await openQuestion(user);
    await user.click(within(dialog).getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(question()).toBeNull());

    expect(url().value).toBe("https://api.example.com/items");
    expect(method().value).toBe("POST");
    expect(historyTab.textContent).toBe(historyLabel);
    await user.click(historyTab);
    expect(
      within(screen.getByRole("tabpanel", { name: "History" })).getByRole(
        "button",
        { name: /^GET 200 .* \/items api\.example\.com$/ },
      ),
    ).toBeDefined();
  });

  test("closes the find box, which stays closed for the next response", async () => {
    const { user, calls } = await withResponse();
    await user.click(screen.getByRole("button", { name: "Search in body" }));
    expect(screen.getByRole("search", { name: "Body" })).toBeDefined();

    const dialog = await openQuestion(user);
    await user.click(within(dialog).getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(question()).toBeNull());
    await user.click(screen.getByRole("button", { name: "Send" }));
    await act(async () => calls[1]?.settle(responseResult(textResponse("y"))));

    expect(screen.getByText("y")).toBeDefined();
    expect(screen.queryByRole("search", { name: "Body" })).toBeNull();
  });
});
