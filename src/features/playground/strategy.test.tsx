import { act, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { FAILURE_CODES } from "@/domain/errors/failure-codes";
import { EXECUTION_STRATEGIES } from "@/domain/request/schema";
import { failureResult } from "@/execution/contract/result";
import { makeRequest } from "@/test/fixtures/requests";
import { makePlainTemplate } from "@/test/fixtures/templates";
import { fakeTemplateServices } from "@/test/template-services";
import { renderPlayground } from "./test-utils";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Strategy selector (FR-04)", () => {
  test("offers both strategies, with browser-direct selected", () => {
    const { strategy } = renderPlayground();

    expect(
      Array.from(strategy().options, ({ value, text }) => [value, text]),
    ).toEqual([
      ["browser", "Browser-direct"],
      ["proxy", "Backend proxy"],
    ]);
    expect(strategy().value).toBe("browser");
  });

  test("describes the selected strategy", async () => {
    const { user, strategy } = renderPlayground();
    const description = () =>
      document.getElementById(strategy().getAttribute("aria-describedby") ?? "")
        ?.textContent;

    expect(description()).toContain("Sent from your browser.");

    await user.selectOptions(strategy(), "proxy");

    expect(description()).toContain("Sent through the RestLab server.");
  });

  test.each(EXECUTION_STRATEGIES)(
    "sends with the %s strategy",
    async (value) => {
      const { user, strategy, sendTo, calls } = renderPlayground();

      await user.selectOptions(strategy(), value);
      await sendTo();

      expect(calls[0].request.strategy).toBe(value);
    },
  );

  test.each(
    EXECUTION_STRATEGIES.flatMap((value) =>
      FAILURE_CODES.map((code) => [value, code] as const),
    ),
  )("stays on %s after %s and sends nothing more", async (value, code) => {
    const { user, strategy, sendTo, calls, executor } = renderPlayground();
    await user.selectOptions(strategy(), value);
    await sendTo("https://a.example");

    await act(async () => calls[0].settle(failureResult(code, value)));

    expect(strategy().value).toBe(value);
    expect(executor).toHaveBeenCalledTimes(1);
  });

  test("stays on the chosen strategy after Cancel", async () => {
    const { user, strategy, sendTo } = renderPlayground();
    await user.selectOptions(strategy(), "proxy");
    await sendTo();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(strategy().value).toBe("proxy");
  });

  test("the hint follows the strategy that ran, not the one selected later", async () => {
    const { user, strategy, sendTo, calls } = renderPlayground();
    await sendTo();
    await act(async () =>
      calls[0].settle(failureResult("NETWORK_ERROR", "browser")),
    );
    const before = screen.getByRole("status").textContent;
    expect(before).toContain("CORS");

    await user.selectOptions(strategy(), "proxy");

    expect(screen.getByRole("status").textContent).toBe(before);
  });
});

describe("Strategy selector where the proxy is off (FR-04, ADR-039)", () => {
  const description = (strategy: HTMLSelectElement) =>
    document.getElementById(strategy.getAttribute("aria-describedby") ?? "")
      ?.textContent;

  test("offers only browser-direct and says where the proxy works", async () => {
    vi.stubEnv("RESTLAB_PROXY", "off");
    const { strategy, sendTo, calls } = renderPlayground();

    expect(
      Array.from(strategy().options, ({ value, disabled }) => [
        value,
        disabled,
      ]),
    ).toEqual([
      ["browser", false],
      ["proxy", true],
    ]);
    expect(description(strategy())).toContain(
      "Backend proxy only works when you run RestLab yourself.",
    );

    await sendTo();

    expect(calls[0].request.strategy).toBe("browser");
  });

  test("a template saved with the proxy keeps it until the user changes it", async () => {
    vi.stubEnv("RESTLAB_PROXY", "off");
    const services = fakeTemplateServices();
    const store = await services.openStore();
    if (!store.ok) throw new Error("The store did not open.");
    await store.value.create(
      makePlainTemplate({
        name: "Users",
        request: makeRequest({ strategy: "proxy" }),
      }),
    );
    const { user, strategy, send, calls } = renderPlayground(services);

    await user.click(await screen.findByRole("button", { name: /^Users/ }));

    await waitFor(() => expect(strategy().value).toBe("proxy"));
    expect(description(strategy())).toContain("Choose Browser-direct");

    await user.click(send());
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].request.strategy).toBe("proxy");
  });
});

describe("Strategy in saved templates (FR-03, FR-04)", () => {
  test("is saved, restored by loading, and marks the template as modified when changed", async () => {
    const services = fakeTemplateServices();
    const first = renderPlayground(services);
    await screen.findByText(/^No saved templates yet/);
    await first.user.type(first.url(), "https://api.example.com/users");
    await first.user.selectOptions(first.strategy(), "proxy");
    await first.user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("dialog");
    await first.user.type(
      within(dialog).getByRole("textbox", { name: "Name" }),
      "Users",
    );
    await first.user.click(
      within(dialog).getByRole("radio", { name: "Save without encryption" }),
    );
    await first.user.click(
      within(dialog).getByRole("button", { name: "Save" }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    first.unmount();

    const second = renderPlayground(fakeTemplateServices(services.factory));
    expect(second.strategy().value).toBe("browser");
    await second.user.click(
      await screen.findByRole("button", { name: /^Users/ }),
    );

    await waitFor(() => expect(second.strategy().value).toBe("proxy"));
    const line = () => screen.getByText("Template:").parentElement?.textContent;
    expect(line()).toBe("Template: Users");

    await second.user.selectOptions(second.strategy(), "browser");

    expect(line()).toContain("Modified");
  });
});
