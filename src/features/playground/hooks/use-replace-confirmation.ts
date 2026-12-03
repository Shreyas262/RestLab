import { useRef, useState } from "react";

/**
 * Asks before unsaved edits are replaced. The answer arrives once the dialog is
 * gone and has returned focus, so what follows can open another dialog or move focus.
 */
export function useReplaceConfirmation() {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const isOpen = useRef(false);
  const replace = useRef(false);
  const resolve = useRef<((replace: boolean) => void) | null>(null);

  function ask(question: string): Promise<boolean> {
    // A newer question takes the place of one that was never answered.
    resolve.current?.(false);
    isOpen.current = true;
    replace.current = false;
    setDescription(question);
    setOpen(true);
    return new Promise((answer) => {
      resolve.current = answer;
    });
  }

  return {
    ask,
    dialog: {
      open,
      description,
      onReplace() {
        replace.current = true;
      },
      onClose() {
        isOpen.current = false;
        setOpen(false);
      },
      onClosed() {
        // Radix also calls this right after opening, when Strict Mode mounts the dialog twice.
        if (isOpen.current) return;
        resolve.current?.(replace.current);
        resolve.current = null;
      },
    },
  };
}
