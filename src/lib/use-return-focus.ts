import { useRef } from "react";

type FocusHandler = (event: Event) => void;

/**
 * Returns focus to the element that had it when a dialog opened. Radix does this
 * only for a dialog with a `Trigger`, and ours are opened from state.
 */
export function useReturnFocus(handlers: {
  onOpenAutoFocus?: FocusHandler;
  onCloseAutoFocus?: FocusHandler;
}) {
  const opener = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus(event: Event) {
      // Radix calls this before it moves focus into the dialog.
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement ? active : null;
      handlers.onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus(event: Event) {
      handlers.onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      // Does nothing when the element is gone, so focus set meanwhile is kept.
      opener.current?.focus();
    },
  };
}
