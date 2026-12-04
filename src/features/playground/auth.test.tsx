import { act, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { responseResult } from "@/execution/contract/result";
import { makeResponse } from "@/test/fixtures/responses";
import { fakeTemplateServices } from "@/test/template-services";
import { renderPlayground } from "./test-utils";

const URL = "https://api.example.com/items";

const type = () =>
  screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Authentication type",
  });
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const requestPanel = () =>
  within(screen.getByRole("region", { name: "Request" }));

async function renderReady(services = fakeTemplateServices()) {
  const playground = renderPlayground(services);
  await screen.findByText(/^No saved templates yet/);
  const { user, tab } = playground;
  return {
    ...playground,
    async choose(value: string) {
      await user.click(tab("Auth"));
      await user.selectOptions(type(), value);
    },
  };
}

describe("Auth tab (FR-12)", () => {
  test("starts with no authentication and adds nothing", async () => {
    const { user, tab, calls, sendTo } = await renderReady();
    await user.click(tab("Auth"));
    expect(type().value).toBe("none");
    expect(tab("Auth").textContent).toBe("Auth");

    await sendTo();

    expect(calls[0].request.auth).toEqual({ type: "none" });
  });

  test("sends a bearer token, and the tab shows that it is in use", async () => {
    const { user, tab, choose, calls, sendTo } = await renderReady();
    await choose("bearer");
    await user.type(field("Token"), "tok");
    expect(tab("Auth").textContent).toBe("Auth1 (1 in use)");

    await sendTo();

    expect(calls[0].request.auth).toEqual({ type: "bearer", token: "tok" });
  });

  test("sends a user name and password", async () => {
    const { user, choose, calls, sendTo } = await renderReady();
    await choose("basic");
    await user.type(field("User name"), "ada");
    await user.type(field("Password"), "p:w");

    await sendTo();

    expect(calls[0].request.auth).toEqual({
      type: "basic",
      username: "ada",
      password: "p:w",
    });
  });

  test("sends an API key in the chosen place, and keeps it when the place changes", async () => {
    const { user, choose, calls, sendTo } = await renderReady();
    await choose("apiKey");
    await user.type(field("Header name"), "key");
    await user.type(field("Key"), "k1");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Send in" }),
      "query",
    );
    expect(field("Parameter name").value).toBe("key");

    await sendTo();

    expect(calls[0].request.auth).toEqual({
      type: "apiKey",
      placement: "query",
      name: "key",
      value: "k1",
    });
  });

  test("switching the type forgets what was entered, and nothing counts as changed", async () => {
    const { user, choose, calls, sendTo } = await renderReady();
    await choose("bearer");
    await user.type(field("Token"), "secret");
    expect(requestPanel().getByText(/Not saved/)).toBeDefined();

    await user.selectOptions(type(), "none");
    expect(requestPanel().queryByText(/Not saved/)).toBeNull();
    await user.selectOptions(type(), "bearer");
    expect(field("Token").value).toBe("");
    await user.selectOptions(type(), "none");

    await sendTo();
    expect(calls[0].request.auth).toEqual({ type: "none" });
  });
});

describe("Secrets in the Auth tab (FR-12, NFR-05)", () => {
  test("are hidden until Show is pressed", async () => {
    const { user, choose } = await renderReady();
    await choose("bearer");
    expect(field("Token").type).toBe("password");
    expect(field("Token").autocomplete).toBe("new-password");

    const show = screen.getByRole("button", { name: "Show token" });
    await user.click(show);
    expect(field("Token").type).toBe("text");
    expect(show.getAttribute("aria-pressed")).toBe("true");

    await user.click(show);
    expect(field("Token").type).toBe("password");
  });

  test("the final URL says where the key goes, but not the key", async () => {
    const { user, url, choose } = await renderReady();
    await user.type(url(), URL);
    await choose("apiKey");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Send in" }),
      "query",
    );
    await user.type(field("Parameter name"), "api_key");
    await user.type(field("Key"), "secret");

    expect(screen.getByText(`${URL}?api_key=*****`)).toBeDefined();
    expect(document.body.textContent).not.toContain("secret");
  });

  test("the history restores the key, but does not show it", async () => {
    const { user, url, send, calls, choose, tab } = await renderReady();
    await user.type(url(), URL);
    await choose("apiKey");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Send in" }),
      "query",
    );
    await user.type(field("Parameter name"), "api_key");
    await user.type(field("Key"), "secret");
    await user.click(send());
    await act(async () => calls[0].settle(responseResult(makeResponse())));
    await user.click(screen.getByRole("button", { name: "New request" }));
    await user.click(await screen.findByRole("button", { name: "Replace" }));
    await waitFor(() => expect(url().value).toBe(""));
    expect(tab("Auth").textContent).toBe("Auth");

    await user.click(screen.getByRole("tab", { name: "History" }));
    const history = screen.getByRole("tabpanel", { name: "History" });
    expect(history.innerHTML).not.toContain("secret");
    await user.click(within(history).getByRole("button", { name: /^GET/ }));

    await waitFor(() => expect(url().value).toBe(URL));
    await user.click(tab("Auth"));
    expect(field("Key").value).toBe("secret");
  });
});

describe("A credential that will not be sent (FR-12)", () => {
  test("says that the header row is sent instead", async () => {
    const { user, tab, choose } = await renderReady();
    await user.click(tab("Headers"));
    await user.click(screen.getByRole("button", { name: "Add header" }));
    await user.keyboard("authorization");
    await choose("bearer");
    await user.type(field("Token"), "tok");

    expect(
      screen.getByText(/The Headers tab has its own "Authorization" header/),
    ).toBeDefined();
    expect(tab("Auth").textContent).toBe("Auth");
  });

  test("says that the parameter in the URL is sent instead", async () => {
    const { user, url, choose } = await renderReady();
    await user.type(url(), `${URL}?key=mine`);
    await choose("apiKey");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Send in" }),
      "query",
    );
    await user.type(field("Parameter name"), "key");

    expect(
      screen.getByText(/The URL or the Params tab already has "key"/),
    ).toBeDefined();
  });

  test("warns about a header that the strategy drops", async () => {
    const { user, strategy, choose } = await renderReady();
    await choose("apiKey");
    await user.type(field("Header name"), "Cookie");
    expect(
      screen.getByText(/Browsers don't let web pages set "Cookie"/),
    ).toBeDefined();

    await user.selectOptions(strategy(), "proxy");
    expect(screen.queryByText(/Warning/)).toBeNull();

    await user.clear(field("Header name"));
    await user.type(field("Header name"), "Host");
    expect(screen.getByText(/The proxy doesn't forward "Host"/)).toBeDefined();
  });
});

describe("A refused Send (FR-06, FR-12, NFR-06)", () => {
  test("opens the tab, moves to the problem, and describes it", async () => {
    const { user, tab, choose, executor, sendTo } = await renderReady();
    await choose("apiKey");
    await user.type(field("Header name"), "X-Key");
    await user.click(tab("Params"));

    await sendTo();

    expect(executor).not.toHaveBeenCalled();
    expect(tab("Auth").getAttribute("aria-selected")).toBe("true");
    expect(tab("Auth").textContent).toContain("(has errors)");
    await waitFor(() => expect(document.activeElement).toBe(field("Key")));
    expect(field("Key").getAttribute("aria-invalid")).toBe("true");
    expect(field("Header name").getAttribute("aria-invalid")).toBeNull();
    const described = field("Key").getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(described)?.textContent).toBe(
      "Enter the key.",
    );
    expect(screen.getByText("Request not sent. Enter the key.")).toBeDefined();
  });

  test("the problem goes away with the next edit", async () => {
    const { user, choose, sendTo } = await renderReady();
    await choose("bearer");
    await sendTo();
    expect(await screen.findByText("Enter a token.")).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(field("Token")));

    await user.keyboard("tok");
    await waitFor(() =>
      expect(screen.queryByText("Enter a token.")).toBeNull(),
    );
  });

  test("another type starts without the problem of the last one", async () => {
    const { user, tab, choose, calls, send, sendTo } = await renderReady();
    await choose("bearer");
    await sendTo();
    await screen.findByText("Enter a token.");

    await user.selectOptions(type(), "basic");
    await waitFor(() =>
      expect(tab("Auth").textContent).not.toContain("errors"),
    );
    expect(field("User name").getAttribute("aria-invalid")).toBeNull();

    await user.selectOptions(type(), "none");
    await user.click(send());
    await waitFor(() => expect(calls).toHaveLength(1));
  });
});

describe("Templates with authentication (FR-12, FR-03)", () => {
  test.each(["plain", "encrypted"])(
    "a %s template restores it, and the next request starts without it",
    async (storage) => {
      const services = fakeTemplateServices();
      const first = await renderReady(services);
      await first.user.type(first.url(), URL);
      await first.choose("basic");
      await first.user.type(field("User name"), "ada");
      await first.user.type(field("Password"), "secret");
      await first.user.click(screen.getByRole("button", { name: "Save" }));
      const dialog = within(await screen.findByRole("dialog"));
      await first.user.type(
        dialog.getByRole("textbox", { name: "Name" }),
        "Mine",
      );
      if (storage === "plain") {
        await first.user.click(
          dialog.getByRole("radio", { name: "Save without encryption" }),
        );
      } else {
        await first.user.click(
          dialog.getByRole("radio", { name: "Encrypt with a passphrase" }),
        );
        for (const label of ["Passphrase", "Confirm passphrase"]) {
          await first.user.type(dialog.getByLabelText(label), "correct horse");
        }
      }
      await first.user.click(dialog.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      first.unmount();

      const { user, url, tab, calls, send } = renderPlayground(
        fakeTemplateServices(services.factory),
      );
      await user.click(await screen.findByRole("button", { name: /^Mine/ }));
      if (storage === "encrypted") {
        const unlock = within(await screen.findByRole("dialog"));
        await user.type(unlock.getByLabelText("Passphrase"), "correct horse");
        await user.click(unlock.getByRole("button", { name: "Unlock" }));
      }
      await waitFor(() => expect(url().value).toBe(URL));
      await user.click(tab("Auth"));
      expect(field("User name").value).toBe("ada");
      expect(field("Password").value).toBe("secret");
      expect(field("Password").type).toBe("password");

      await user.click(screen.getByRole("button", { name: "New request" }));
      await waitFor(() => expect(url().value).toBe(""));
      await user.type(url(), URL);
      await user.click(send());
      await waitFor(() => expect(calls).toHaveLength(1));
      expect(calls[0].request.auth).toEqual({ type: "none" });
    },
  );
});
