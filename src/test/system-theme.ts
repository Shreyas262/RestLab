/**
 * Stands in for the operating system's light or dark setting. jsdom has no
 * `matchMedia`, so `setup.ts` installs this one and resets it after each test.
 */
let dark = false;
const listeners = new Set<() => void>();

export const systemTheme = {
  set(theme: "light" | "dark") {
    dark = theme === "dark";
    for (const listener of [...listeners]) listener();
  },
  listenerCount: () => listeners.size,
};

export function fakeMatchMedia(media: string) {
  return {
    media,
    get matches() {
      return media === "(prefers-color-scheme: dark)" && dark;
    },
    addEventListener: (_type: "change", listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: "change", listener: () => void) => {
      listeners.delete(listener);
    },
  };
}

export function resetSystemTheme() {
  dark = false;
  listeners.clear();
}
