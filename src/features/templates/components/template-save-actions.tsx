import { CopyPlusIcon, SaveIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { RequestConfig } from "@/domain/request/schema";
import type { Templates } from "../hooks/use-templates";
import { SaveTemplateDialog } from "./save-template-dialog";

export interface PendingSave {
  /** The request as it was when the save started. */
  request: RequestConfig;
  /** Called with the template's id once it is stored. */
  onSaved: (id: string) => void;
}

interface TemplateSaveActionsProps {
  templates: Templates;
  loadedId: string | null;
  beginSave: () => PendingSave;
  onError: (message: string | null) => void;
}

/**
 * Save updates the loaded template, or asks for a name and storage choice when
 * nothing is loaded. Both buttons are `type="button"` so they never send the request.
 */
export function TemplateSaveActions({
  templates,
  loadedId,
  beginSave,
  onError,
}: TemplateSaveActionsProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const loaded = templates.templates.find(({ id }) => id === loadedId) ?? null;
  const disabled = templates.status === "loading" || saving;

  async function save() {
    onError(null);
    if (!loaded) {
      setDialogOpen(true);
      return;
    }
    setSaving(true);
    const { request, onSaved } = beginSave();
    const result = await templates.update(loaded.id, request);
    setSaving(false);
    if (result.ok) onSaved(result.value.id);
    else onError(result.error.message);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => void save()}
      >
        <SaveIcon aria-hidden="true" />
        {saving ? "Saving…" : "Save"}
      </Button>
      {loaded && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            onError(null);
            setDialogOpen(true);
          }}
        >
          <CopyPlusIcon aria-hidden="true" />
          Save as new
        </Button>
      )}
      <SaveTemplateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={async ({ name, passphrase }) => {
          const { request, onSaved } = beginSave();
          const result = await templates.create({ name, passphrase, request });
          if (result.ok) onSaved(result.value.id);
          return result;
        }}
      />
    </>
  );
}
