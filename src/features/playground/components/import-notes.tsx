import { InfoIcon, XIcon } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";

interface ImportNotesProps {
  notes: readonly string[];
  onDismiss: () => void;
}

/** What an imported command asked for that the editor does not have. */
export function ImportNotes({ notes, onDismiss }: ImportNotesProps) {
  const headingId = useId();
  if (notes.length === 0) return null;

  return (
    <div
      role="group"
      aria-labelledby={headingId}
      className="flex items-start gap-2 rounded-lg border bg-muted/50 p-3"
    >
      <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p id={headingId} className="font-medium">
          Imported, with changes
        </p>
        <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 wrap-anywhere">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Dismiss import notes"
        title="Dismiss"
        className="-mt-1 -mr-1"
        onClick={onDismiss}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
