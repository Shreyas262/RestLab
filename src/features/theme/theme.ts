export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

const THEME_COOKIE = "theme";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

const DARK_CLASS = "dark";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";
const COOKIE_PATTERN = `(?:^|; )${THEME_COOKIE}=(light|dark)(?:;|$)`;

/**
 * Runs in `<head>`, before the first paint, so the page never shows the other theme
 * (ADR-033). It cannot import anything, so it repeats what `applyTheme` does.
 * It is a constant: never build it from user or response data.
 */
export const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/${COOKIE_PATTERN}/);document.documentElement.classList.toggle("${DARK_CLASS}",m?m[1]==="dark":matchMedia("${SYSTEM_DARK_QUERY}").matches)}catch(e){}})()`;

export function isThemePreference(value: string): value is ThemePreference {
  return (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** No cookie, or one with an unknown value, means the system setting. */
export function readThemePreference(): ThemePreference {
  const value = new RegExp(COOKIE_PATTERN).exec(document.cookie)?.[1];
  return value !== undefined && isThemePreference(value) ? value : "system";
}

/** Choosing the system setting deletes the cookie, so nothing is stored for the default. */
export function storeThemePreference(preference: ThemePreference): void {
  const [value, maxAge] =
    preference === "system" ? ["", 0] : [preference, ONE_YEAR_SECONDS];
  document.cookie = `${THEME_COOKIE}=${value}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function applyTheme(preference: ThemePreference): void {
  document.documentElement.classList.toggle(
    DARK_CLASS,
    preference === "system"
      ? window.matchMedia(SYSTEM_DARK_QUERY).matches
      : preference === "dark",
  );
}

/** Calls back when the operating system switches between light and dark. Returns the cleanup. */
export function onSystemThemeChange(callback: () => void): () => void {
  const query = window.matchMedia(SYSTEM_DARK_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
