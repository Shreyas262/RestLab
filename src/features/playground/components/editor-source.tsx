import {
  BookmarkIcon,
  CheckIcon,
  FilePlusIcon,
  GlobeIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useEffectEvent } from "react";

export const NOTICE_MS = 4000;

export interface EditorNotice {
  text: string;
}

/** What the editor holds. */
export type EditorContent =
  { kind: "new" } | { kind: "template" | "sample"; name: string };

const SOURCES: Readonly<
  Record<EditorContent["kind"], { label: string; icon: LucideIcon }>
> = {
  new: { label: "New request", icon: FilePlusIcon },
  template: { label: "Template:", icon: BookmarkIcon },
  sample: { label: "Sample:", icon: GlobeIcon },
};

interface EditorSourceProps {
  content: EditorContent;
  edited: boolean;
  /** Confirms that something was just put in the editor. A new object is a new notice. */
  notice: EditorNotice | null;
  onNoticeEnd: () => void;
  saveError: string | null;
}

/** Says what is being edited, so replaced content never goes unnoticed. */
export function EditorSource({
  content,
  edited,
  notice,
  onNoticeEnd,
  saveError,
}: EditorSourceProps) {
  const { label, icon: Icon } = SOURCES[content.kind];
  const endNotice = useEffectEvent(onNoticeEnd);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => endNotice(), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex min-w-0 items-center gap-2">
          <Icon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <p className="min-w-0 break-words">
            {content.kind === "new" ? (
              <span className="font-medium">{label}</span>
            ) : (
              <>
                <span className="text-muted-foreground">{label}</span>{" "}
                <span className="font-medium">{content.name}</span>
              </>
            )}
            {edited && (
              <span>
                {" "}
                · {content.kind === "new" ? "Not saved" : "Modified"}
              </span>
            )}
          </p>
        </div>
        <div aria-live="polite">
          {notice && (
            <p className="flex animate-in items-center gap-1.5 text-muted-foreground duration-200 fade-in-0 slide-in-from-right-2">
              <CheckIcon aria-hidden="true" className="size-4 shrink-0" />
              {notice.text}
            </p>
          )}
        </div>
      </div>
      {saveError && (
        <p role="alert" className="text-destructive">
          {saveError}
        </p>
      )}
    </div>
  );
}
