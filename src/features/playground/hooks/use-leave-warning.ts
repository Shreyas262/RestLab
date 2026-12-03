import { useEffect } from "react";

/**
 * Lets the browser ask before a reload, a closed tab, or another site discards
 * unsaved edits. The browser decides on the wording, and may skip the question
 * when the user has not touched the page. Moving between RestLab's own pages
 * keeps the editor, so it does not ask then.
 */
export function useLeaveWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
}
