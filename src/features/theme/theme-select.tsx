"use client";

import { useId, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  applyTheme,
  isThemePreference,
  onSystemThemeChange,
  readThemePreference,
  storeThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from "./theme";

const LABELS: Readonly<Record<ThemePreference, string>> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

// Browsers have no widely supported event for cookie changes.
const subscribeToNothing = () => () => {};

export function ThemeSelect() {
  const id = useId();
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
    <div>
      <Label htmlFor={id} className="sr-only">
        Theme
      </Label>
      <NativeSelect
        id={id}
        size="sm"
        value={chosen ?? stored}
        onChange={(event) => {
          const { value } = event.target;
          if (!isThemePreference(value)) return;
          storeThemePreference(value);
          setChosen(value);
        }}
      >
        {THEME_PREFERENCES.map((preference) => (
          <NativeSelectOption key={preference} value={preference}>
            {LABELS[preference]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
