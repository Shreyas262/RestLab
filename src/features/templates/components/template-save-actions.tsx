import { ChevronDownIcon, CopyPlusIcon, SaveIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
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
  /** Says at the editor why it cannot be saved, and returns false then. */
  checkSave: () => boolean;
  beginSave: () => PendingSave;
  onError: (message: string | null) => void;
}

/**
 * Save updates the loaded template, or asks for a name and storage choice when
 * nothing is loaded. With a template loaded, a menu next to it offers Save as new.
 */
export function TemplateSaveActions({
  templates,
  loadedId,
  checkSave,
  beginSave,
  onError,
}: TemplateSaveActionsProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveAsNew = useRef(false);
  const loaded = templates.templates.find(({ id }) => id === loadedId) ?? null;
  const disabled = templates.status === "loading" || saving;

  async function save() {
    onError(null);
    if (!checkSave()) return;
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
      <div className="flex">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          className={cn("shadow-xs", loaded && "rounded-r-none")}
          onClick={() => void save()}
        >
          <SaveIcon aria-hidden="true" />
          {saving ? "Saving…" : "Save"}
        </Button>
        {loaded && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={disabled}
                aria-label="More ways to save"
                title="More ways to save"
                className="-ml-px rounded-l-none shadow-xs"
              >
                <ChevronDownIcon aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-auto"
              onCloseAutoFocus={(event) => {
                if (!saveAsNew.current) return;
                saveAsNew.current = false;
                onError(null);
                if (!checkSave()) {
                  // Focus stays where checkSave put it, instead of returning to the menu button.
                  event.preventDefault();
                  return;
                }
                // Only now, so the dialog finds focus on the menu button and can return it there.
                setDialogOpen(true);
              }}
            >
              <DropdownMenuItem
                onSelect={() => {
                  saveAsNew.current = true;
                }}
              >
                <CopyPlusIcon aria-hidden="true" />
                Save as new
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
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
