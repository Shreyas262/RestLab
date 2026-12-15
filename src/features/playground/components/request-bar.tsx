import { SendIcon, XIcon } from "lucide-react";
import { useId, type ChangeEvent } from "react";
import {
  useFormState,
  type Control,
  type UseFormRegister,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { looksLikeCurl } from "@/domain/request/curl/import-curl";
import { HTTP_METHODS, type RequestConfig } from "@/domain/request/schema";

interface RequestBarProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  executing: boolean;
  onCancel: () => void;
  /** Called instead of filling the URL field with a pasted `curl` command. */
  onPasteCurl: (command: string) => void;
  /** Called after every change of the URL. */
  onUrlChange: (url: string) => void;
}

export function RequestBar({
  control,
  register,
  executing,
  onCancel,
  onPasteCurl,
  onUrlChange,
}: RequestBarProps) {
  const id = useId();
  const methodId = `${id}-method`;
  const urlId = `${id}-url`;
  const urlErrorId = `${id}-url-error`;
  // useFormState instead of form.formState: a fresh object per change, so React Compiler memoization never serves stale errors.
  const { errors } = useFormState({ control, name: "url" });
  const urlError = errors.url?.message;

  return (
    // Sized by the width of its pane, not of the window, because the divider changes it.
    <div className="@container">
      <div className="flex flex-col gap-2 @sm:flex-row @sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <div>
            <Label htmlFor={methodId} className="sr-only">
              Method
            </Label>
            <NativeSelect
              id={methodId}
              className="font-mono font-semibold [&>select]:h-10"
              {...register("method")}
            >
              {HTTP_METHODS.map((method) => (
                <NativeSelectOption key={method} value={method}>
                  {method}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Label htmlFor={urlId} className="sr-only">
              URL
            </Label>
            <Input
              id={urlId}
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://api.example.com/items"
              className="h-10 font-mono"
              aria-invalid={urlError ? true : undefined}
              aria-describedby={urlError ? urlErrorId : undefined}
              onPaste={(event) => {
                const text = event.clipboardData.getData("text");
                if (!looksLikeCurl(text)) return;
                event.preventDefault();
                onPasteCurl(text);
              }}
              {...register("url", {
                onChange: (event: ChangeEvent<HTMLInputElement>) =>
                  onUrlChange(event.target.value),
              })}
            />
            {urlError && (
              <p id={urlErrorId} className="text-sm text-destructive">
                {urlError}
              </p>
            )}
          </div>
        </div>

        <div className="flex">
          {/* One element for both actions keeps keyboard focus in place when the label changes. */}
          {executing ? (
            <Button
              key="action"
              type="button"
              variant="outline"
              className="h-10 w-full px-4 @sm:w-24"
              onClick={(event) => {
                // Stops the click from submitting the form if the button re-renders as Send before activation.
                event.preventDefault();
                onCancel();
              }}
            >
              <XIcon aria-hidden="true" />
              Cancel
            </Button>
          ) : (
            <Button
              key="action"
              type="submit"
              className="group h-10 w-full px-4 @sm:w-24"
              aria-keyshortcuts="Control+Enter Meta+Enter"
              title="Send (Ctrl+Enter, or ⌘+Enter on a Mac)"
            >
              <SendIcon
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
              Send
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
