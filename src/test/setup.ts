import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import {
  navigation,
  NOT_FOUND_ERROR,
  resetNavigation,
} from "./next-navigation";
import { fakeMatchMedia, resetSystemTheme } from "./system-theme";

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useSearchParams: () => navigation.searchParams,
  useRouter: () => ({
    replace: navigation.replace,
    push: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  notFound: () => {
    throw new Error(NOT_FOUND_ERROR);
  },
}));

// Testing Library only auto-cleans when test globals are enabled; this project keeps them off.
afterEach(() => {
  cleanup();
  resetNavigation();
  resetSystemTheme();
});

// jsdom has no matchMedia; the theme select reads the system setting with it.
Object.defineProperty(window, "matchMedia", { value: fakeMatchMedia });

// jsdom has no ResizeObserver; Radix primitives such as Checkbox measure themselves with it.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
