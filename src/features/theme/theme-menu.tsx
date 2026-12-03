"use client";

import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  applyTheme,
  isThemePreference,
  onSystemThemeChange,
  readThemePreference,
  storeThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from "./theme";

const OPTIONS: Readonly<
  Record<ThemePreference, { label: string; icon: LucideIcon }>
> = {
  system: { label: "System", icon: MonitorIcon },
  light: { label: "Light", icon: SunIcon },
  dark: { label: "Dark", icon: MoonIcon },
};

// Browsers have no widely supported event for cookie changes.
const subscribeToNothing = () => () => {};

export function ThemeMenu() {
  // The page is prerendered without the cookie, so the stored value is only known in the browser.
  const stored = useSyncExternalStore(
    subscribeToNothing,
    readThemePreference,
    () => "system" as const,
  );
  // Kept in state too, so the choice works for this visit even when the cookie cannot be stored.
  const [chosen, setChosen] = useState<ThemePreference | null>(null);

  useLayoutEffect(() => {
    // Not `stored`: during hydration it is still "system", and applying that would flash.
    const preference = chosen ?? readThemePreference();
    // The script in <head> already did this, but in development React clears the class on the Strict Mode remount.
    applyTheme(preference);
    if (preference !== "system") return;
    return onSystemThemeChange(() => applyTheme("system"));
  }, [chosen]);

  return (
    // Not modal: a small menu has no reason to hide the page from assistive technology or lock scrolling.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Theme" title="Theme">
          {/* CSS picks the icon, because the prerendered page doesn't know the theme. */}
          <SunIcon aria-hidden="true" className="dark:hidden" />
          <MoonIcon aria-hidden="true" className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuRadioGroup
          value={chosen ?? stored}
          onValueChange={(value) => {
            if (!isThemePreference(value)) return;
            storeThemePreference(value);
            setChosen(value);
          }}
        >
          {THEME_PREFERENCES.map((preference) => {
            const { label, icon: Icon } = OPTIONS[preference];
            return (
              <DropdownMenuRadioItem key={preference} value={preference}>
                <Icon aria-hidden="true" />
                {label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
