import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { importCurl, type CurlImport } from "@/domain/request/curl/import-curl";

export type SuccessfulImport = Extract<CurlImport, { ok: true }>;

/** What the dialog starts with. A refused paste brings its command and message along. */
export interface CurlDraft {
  command: string;
  error: string | null;
}

interface ImportCurlDialogProps {
  /** `null` when the dialog is closed. */
  draft: CurlDraft | null;
  onClose: () => void;
  /** Resolves to false when the user keeps the edits that are in the editor. */
  onImport: (result: SuccessfulImport) => Promise<boolean>;
}

export function ImportCurlDialog({
  draft,
  onClose,
  onImport,
}: ImportCurlDialogProps) {
  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Import cURL</DialogTitle>
          <DialogDescription>
            Paste a curl command for bash or the Windows Command Prompt. It
            fills the editor and sends nothing.
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <ImportCurlForm draft={draft} onImport={onImport} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ImportCurlForm({
  draft,
  onImport,
  onDone,
}: {
  draft: CurlDraft;
  onImport: ImportCurlDialogProps["onImport"];
  onDone: () => void;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const [command, setCommand] = useState(draft.command);
  const [error, setError] = useState(draft.error);
  const commandRef = useRef<HTMLTextAreaElement>(null);

  async function submit() {
    const result = importCurl(command);
    if (!result.ok) {
      // The message must be on the page before the field it describes gets focus.
      flushSync(() => setError(result.message));
      commandRef.current?.focus();
      return;
    }
    if (await onImport(result)) onDone();
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={id}>Command</Label>
        <Textarea
          ref={commandRef}
          id={id}
          value={command}
          onChange={(event) => {
            setCommand(event.target.value);
            setError(null);
          }}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          placeholder="curl https://api.example.com/items"
          className="max-h-[50dvh] min-h-40 font-mono break-all"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {error && (
          <p id={errorId} role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Import</Button>
      </DialogFooter>
    </form>
  );
}
