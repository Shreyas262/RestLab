import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { systemTheme } from "@/test/system-theme";
import { THEME_SCRIPT } from "./theme";
import { ThemeSelect } from "./theme-select";

const root = document.documentElement;
const isDark = () => root.classList.contains("dark");
const select = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "Theme" });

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

describe("theme select (FR-08)", () => {
  test("follows the system by default, also when it changes, and stores nothing", () => {
    systemTheme.set("dark");
    render(<ThemeSelect />);

    expect(select().value).toBe("system");
    expect(isDark()).toBe(true);

    act(() => systemTheme.set("light"));
    expect(isDark()).toBe(false);
    expect(document.cookie).toBe("");
  });

  test("applies a choice and stores it in the cookie", async () => {
    const write = vi.spyOn(document, "cookie", "set");
    render(<ThemeSelect />);

    await userEvent.selectOptions(select(), "Dark");

    expect(isDark()).toBe(true);
    expect(select().value).toBe("dark");
    expect(write).toHaveBeenCalledWith(
      "theme=dark; path=/; max-age=31536000; SameSite=Lax",
    );
  });

  test("shows and applies the stored choice on the next visit", () => {
    document.cookie = "theme=dark; path=/";

    render(<ThemeSelect />);

    expect(select().value).toBe("dark");
    expect(isDark()).toBe(true);
  });

  test("keeps a choice when the system changes later", async () => {
    render(<ThemeSelect />);
    await userEvent.selectOptions(select(), "Light");

    act(() => systemTheme.set("dark"));

    expect(isDark()).toBe(false);
  });

  test("going back to System follows it again and deletes the cookie", async () => {
    document.cookie = "theme=light; path=/";
    systemTheme.set("dark");
    render(<ThemeSelect />);

    await userEvent.selectOptions(select(), "System");

    expect(isDark()).toBe(true);
    expect(document.cookie).toBe("");
  });

  test("applies a choice for this visit when the cookie is not stored", async () => {
    vi.spyOn(document, "cookie", "set").mockImplementation(() => {});
    render(<ThemeSelect />);

    await userEvent.selectOptions(select(), "Dark");

    expect(select().value).toBe("dark");
    expect(isDark()).toBe(true);
  });

  test("never applies the other theme while hydrating", () => {
    document.cookie = "theme=dark; path=/";
    runScript();
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(<ThemeSelect />);
    const toggle = vi.spyOn(root.classList, "toggle");

    render(<ThemeSelect />, { container, hydrate: true });

    expect(toggle.mock.calls.length).toBeGreaterThan(0);
    expect(toggle.mock.calls.every(([, dark]) => dark === true)).toBe(true);
    expect(select().value).toBe("dark");
  });

  test("stops listening to the system when removed", () => {
    const { unmount } = render(<ThemeSelect />);
    expect(systemTheme.listenerCount()).toBe(1);

    unmount();

    expect(systemTheme.listenerCount()).toBe(0);
  });
});
