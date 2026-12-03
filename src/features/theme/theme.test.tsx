import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { systemTheme } from "@/test/system-theme";
import { THEME_SCRIPT } from "./theme";
import { ThemeMenu } from "./theme-menu";

const root = document.documentElement;
const isDark = () => root.classList.contains("dark");

async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: "Theme" }));
}

async function choose(name: "System" | "Light" | "Dark") {
  await openMenu();
  await userEvent.click(screen.getByRole("menuitemradio", { name }));
}

/** Opens the menu, because the choice is only marked there. */
async function checkedOption() {
  await openMenu();
  return screen.getByRole("menuitemradio", { checked: true }).textContent;
}

/** Runs the script as the browser does while it parses `<head>`. */
function runScript() {
  new Function(THEME_SCRIPT)();
}

afterEach(() => {
  vi.restoreAllMocks();
  document.cookie = "theme=; path=/; max-age=0";
  document.cookie = "mytheme=; path=/; max-age=0";
  root.className = "";
});

describe("theme script in <head> (FR-08, ADR-033)", () => {
  test.each([
    { system: "light", cookie: null, dark: false },
    { system: "dark", cookie: null, dark: true },
    { system: "light", cookie: "dark", dark: true },
    { system: "dark", cookie: "light", dark: false },
    { system: "dark", cookie: "purple", dark: true },
    { system: "light", cookie: "darker", dark: false },
  ] as const)(
    "system $system and cookie $cookie: dark is $dark",
    ({ system, cookie, dark }) => {
      systemTheme.set(system);
      if (cookie) document.cookie = `theme=${cookie}; path=/`;

      runScript();

      expect(isDark()).toBe(dark);
    },
  );

  test("ignores another cookie whose name ends in theme", () => {
    document.cookie = "mytheme=dark; path=/";

    runScript();

    expect(isDark()).toBe(false);
  });

  test("keeps the other classes on <html>", () => {
    root.className = "font-sans";
    systemTheme.set("dark");

    runScript();

    expect(root.className).toBe("font-sans dark");
  });

  test("does not throw when cookies cannot be read", () => {
    vi.spyOn(document, "cookie", "get").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });

    expect(runScript).not.toThrow();
  });
});

describe("theme menu (FR-08)", () => {
  test("follows the system by default, also when it changes, and stores nothing", async () => {
    systemTheme.set("dark");
    render(<ThemeMenu />);

    expect(await checkedOption()).toBe("System");
    expect(isDark()).toBe(true);

    act(() => systemTheme.set("light"));
    expect(isDark()).toBe(false);
    expect(document.cookie).toBe("");
  });

  test("applies a choice and stores it in the cookie", async () => {
    const write = vi.spyOn(document, "cookie", "set");
    render(<ThemeMenu />);

    await choose("Dark");

    expect(isDark()).toBe(true);
    expect(await checkedOption()).toBe("Dark");
    expect(write).toHaveBeenCalledWith(
      "theme=dark; path=/; max-age=31536000; SameSite=Lax",
    );
  });

  test("shows and applies the stored choice on the next visit", async () => {
    document.cookie = "theme=dark; path=/";

    render(<ThemeMenu />);

    expect(await checkedOption()).toBe("Dark");
    expect(isDark()).toBe(true);
  });

  test("keeps a choice when the system changes later", async () => {
    render(<ThemeMenu />);
    await choose("Light");

    act(() => systemTheme.set("dark"));

    expect(isDark()).toBe(false);
  });

  test("going back to System follows it again and deletes the cookie", async () => {
    document.cookie = "theme=light; path=/";
    systemTheme.set("dark");
    render(<ThemeMenu />);

    await choose("System");

    expect(isDark()).toBe(true);
    expect(document.cookie).toBe("");
  });

  test("applies a choice for this visit when the cookie is not stored", async () => {
    vi.spyOn(document, "cookie", "set").mockImplementation(() => {});
    render(<ThemeMenu />);

    await choose("Dark");

    expect(await checkedOption()).toBe("Dark");
    expect(isDark()).toBe(true);
  });

  test("never applies the other theme while hydrating", async () => {
    document.cookie = "theme=dark; path=/";
    runScript();
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(<ThemeMenu />);
    const toggle = vi.spyOn(root.classList, "toggle");

    render(<ThemeMenu />, { container, hydrate: true });

    expect(toggle.mock.calls.length).toBeGreaterThan(0);
    expect(toggle.mock.calls.every(([, dark]) => dark === true)).toBe(true);
    expect(await checkedOption()).toBe("Dark");
  });

  test("offers the three choices and works with the keyboard", async () => {
    const user = userEvent.setup();
    render(<ThemeMenu />);

    await user.tab();
    await user.keyboard("{Enter}");
    expect(
      screen.getAllByRole("menuitemradio").map((item) => item.textContent),
    ).toEqual(["System", "Light", "Dark"]);
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(isDark()).toBe(true);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Theme" }),
    );
  });

  test("stops listening to the system when removed", () => {
    const { unmount } = render(<ThemeMenu />);
    expect(systemTheme.listenerCount()).toBe(1);

    unmount();

    expect(systemTheme.listenerCount()).toBe(0);
  });
});
