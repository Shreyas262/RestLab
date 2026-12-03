import { WandSparklesIcon } from "lucide-react";
import { useId, useState } from "react";
import { flushSync } from "react-dom";
import {
  useFormState,
  useWatch,
  type Control,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CONTENT_TYPE_FOR_BODY } from "@/domain/request/body-rules";
import { formatJsonBody } from "@/domain/request/json-body";
import type { BodyType, RequestConfig } from "@/domain/request/schema";

const BODY_TYPE_LABELS: Readonly<Record<BodyType, string>> = {
  none: "None",
  json: "JSON",
  text: "Text",
};

interface BodyEditorProps {
  control: Control<RequestConfig>;
  register: UseFormRegister<RequestConfig>;
  setValue: UseFormSetValue<RequestConfig>;
}

export function BodyEditor({ control, register, setValue }: BodyEditorProps) {
  const id = useId();
  const typeId = `${id}-type`;
  const contentId = `${id}-content`;
  const errorId = `${id}-error`;
  const [method, type, content] = useWatch({
    control,
    name: ["method", "body.type", "body.content"],
  });
  const { errors } = useFormState({ control, name: "body" });
  // Not a form error: those only go away on the next Send, and this one must go with the next edit.
  const [formatProblem, setFormatProblem] = useState({
    content: "",
    message: "",
  });
  const formatError =
    type === "json" && formatProblem.content === content
      ? formatProblem.message
      : "";
  const contentError = errors.body?.content?.message ?? formatError;
  // ADR-017: GET keeps the body in the editor but never sends it.
  const isGet = method === "GET";

  function format() {
    const result = formatJsonBody(content);
    if (result.ok) {
      setValue("body.content", result.content, {
        shouldDirty: true,
        shouldValidate: true,
      });
      return;
    }
    // The message must be on the page before the field it describes gets focus.
    flushSync(() => setFormatProblem({ content, message: result.message }));
    document.getElementById(contentId)?.focus();
  }

  return (
    <div className="flex flex-col gap-3">
      {isGet && (
        <p className="text-muted-foreground">
          GET requests don&apos;t send a body. Anything entered here is kept for
          other methods.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={typeId}>Body type</Label>
        {/* The DOM disabled attribute, not register's disabled option, which would drop the value on submit. */}
        <NativeSelect id={typeId} {...register("body.type")} disabled={isGet}>
          {Object.entries(BODY_TYPE_LABELS).map(([value, label]) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>

      {type !== "none" && (
        <div className="flex flex-col gap-1.5">
          <div className="flex min-h-7 items-center justify-between gap-2">
            <Label htmlFor={contentId}>Body</Label>
            {type === "json" && !isGet && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={format}
              >
                <WandSparklesIcon aria-hidden="true" />
                Format JSON
              </Button>
            )}
          </div>
          <Textarea
            id={contentId}
            spellCheck={false}
            className="min-h-40 font-mono"
            aria-invalid={contentError ? true : undefined}
            aria-describedby={contentError ? errorId : undefined}
            {...register("body.content")}
            disabled={isGet}
          />
          {contentError && (
            <p id={errorId} className="text-destructive">
              {contentError}
            </p>
          )}
          {!isGet && (
            <p className="text-muted-foreground">
              <code className="font-mono">
                Content-Type: {CONTENT_TYPE_FOR_BODY[type]}
              </code>{" "}
              is added unless you set a Content-Type header.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
