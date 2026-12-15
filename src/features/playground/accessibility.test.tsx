import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import {
  failureResult,
  responseResult,
  type ExecutionResult,
} from "@/execution/contract/result";
import { findAccessibilityProblems } from "@/test/axe";
import { makeResponse } from "@/test/fixtures/responses";
import { renderPlayground } from "./test-utils";

const JSON_RESULT = responseResult(
  makeResponse({
    headers: [{ name: "content-type", value: "application/json" }],
    contentType: "application/json",
    bodyClass: "json",
    rawBody: '{"id":1,"name":"Ada"}',
    parsedBody: { id: 1, name: "Ada" },
    sizeBytes: 21,
  }),
);

async function renderReady() {
  const playground = renderPlayground();
  await screen.findByText(/^No saved templates yet/);
  return playground;
}

async function renderResult(result: ExecutionResult) {
  const playground = await renderReady();
  await playground.sendTo();
  await act(async () => playground.calls[0]?.settle(result));
  return playground;
}

/** Saves an encrypted template. It stays unlocked until it is locked. */
async function saveEncrypted({
  user,
  url,
}: Awaited<ReturnType<typeof renderReady>>) {
  await user.type(url(), "https://api.example.com/users");
  await user.click(screen.getByRole("button", { name: "Save" }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByRole("textbox", { name: "Name" }), "Users");
  await user.click(
    dialog.getByRole("radio", { name: "Encrypt with a passphrase" }),
  );
  await user.type(dialog.getByLabelText("Passphrase"), "correct horse");
  await user.type(dialog.getByLabelText("Confirm passphrase"), "correct horse");
  await user.click(dialog.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("axe on the playground (NFR-06)", () => {
  test("before the first request", async () => {
    await renderReady();
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test.each(["Params", "Headers", "Body"] as const)(
    "with the %s tab in use",
    async (name) => {
      const { user, tab, method, addHeader } = await renderReady();
      await user.selectOptions(method(), "POST");
      await user.click(tab(name));
      if (name === "Body") {
        await user.selectOptions(
          screen.getByRole("combobox", { name: "Body type" }),
          "json",
        );
      } else if (name === "Headers") {
        await addHeader();
      } else {
        await user.click(screen.getByRole("button", { name: /^Add/ }));
      }
      expect(await findAccessibilityProblems()).toEqual([]);
    },
  );

  test("with the Add header menu open", async () => {
    const { user, tab } = await renderReady();
    await user.click(tab("Headers"));
    await user.click(screen.getByRole("button", { name: "Add header" }));
    await screen.findByRole("menu");
    // Radix puts an open menu at the end of the body, outside the landmarks, as with the theme menu (ADR-040).
    const problems = (await findAccessibilityProblems()).filter(
      (problem) =>
        !(
          problem.startsWith("region:") &&
          // axe shortens the element, so only the start of the wrapper's tag is certain.
          problem.includes("(<div data-radix-popper-co")
        ),
    );
    expect(problems).toEqual([]);
  });

  test.each(["bearer", "basic", "apiKey"])(
    "with the Auth tab set to %s, before and after a refused Send",
    async (type) => {
      const { user, tab, url, send } = await renderReady();
      await user.type(url(), "https://api.example.com");
      await user.click(tab("Auth"));
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Authentication type" }),
        type,
      );
      expect(await findAccessibilityProblems()).toEqual([]);

      await user.click(send());
      await waitFor(() => expect(tab("Auth").textContent).toContain("errors"));
      expect(await findAccessibilityProblems()).toEqual([]);
    },
  );

  test("after a refused Send", async () => {
    const { user, send } = await renderReady();
    await user.click(send());
    await screen.findByText("Enter a URL.");
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test("while a request is running", async () => {
    const { sendTo } = await renderReady();
    await sendTo();
    await screen.findByRole("button", { name: "Cancel" });
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test.each(["Overview", "Body", "Metadata"])(
    "with a response on the %s tab",
    async (name) => {
      const { user } = await renderResult(JSON_RESULT);
      const response = within(screen.getByRole("region", { name: "Response" }));
      await user.click(response.getByRole("tab", { name }));
      expect(await findAccessibilityProblems()).toEqual([]);
    },
  );

  test("after a failure with a hint", async () => {
    await renderResult(failureResult("NETWORK_ERROR", "browser"));
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test("the question before the response is cleared, and the panel after it", async () => {
    const { user } = await renderResult(JSON_RESULT);
    await user.click(screen.getByRole("button", { name: "Clear response" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.click(within(dialog).getByRole("button", { name: "Clear" }));
    await screen.findByText("Response cleared.");
    expect(await findAccessibilityProblems()).toEqual([]);
  });
});

describe("axe on the template dialogs (NFR-06)", () => {
  test("a save refused without a URL", async () => {
    const { user } = await renderReady();
    await user.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Enter a URL to save the template.");
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test("save dialog with its errors", async () => {
    const { user, url } = await renderReady();
    await user.type(url(), "https://api.example.com/users");
    await user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await dialog.findByText("Choose how to store the template.");
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test("a saved template, its unlock dialog, and its delete dialog", async () => {
    const playground = await renderReady();
    const { user } = playground;
    await saveEncrypted(playground);
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.click(screen.getByRole("button", { name: /^Lock/ }));
    await user.click(screen.getByRole("button", { name: /^Users/ }));
    const unlock = within(await screen.findByRole("dialog"));
    await user.click(unlock.getByRole("button", { name: "Unlock" }));
    await unlock.findByText("Enter the passphrase.");
    expect(await findAccessibilityProblems()).toEqual([]);
    await user.click(unlock.getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: /^Delete/ }));
    await screen.findByRole("alertdialog");
    expect(await findAccessibilityProblems()).toEqual([]);
  });
});
