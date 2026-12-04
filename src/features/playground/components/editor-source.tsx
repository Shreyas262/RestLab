import {
  BookmarkIcon,
  CheckIcon,
  FilePlusIcon,
  GlobeIcon,
  HistoryIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const NOTICE_MS = 4000;

export interface EditorNotice {
  /** One word, because the title strip has little room. */
  label: string;
  /** The whole message, for assistive technology. */
  text: string;
}

/** What the editor holds. */
export type EditorContent =
  { kind: "new" | "history" } | { kind: "template" | "sample"; name: string };

const SOURCES: Readonly<
  Record<EditorContent["kind"], { label: string; icon: LucideIcon }>
> = {
  new: { label: "New request", icon: FilePlusIcon },
  history: { label: "From history", icon: HistoryIcon },
  template: { label: "Template:", icon: BookmarkIcon },
  sample: { label: "Sample:", icon: GlobeIcon },
};

interface EditorSourceProps {
  content: EditorContent;
  edited: boolean;
  /** Confirms that something was just put in the editor. A new object is a new notice. */
  notice: EditorNotice | null;
  onNoticeEnd: () => void;
}

/** Says in the title strip what is being edited, so replaced content never goes unnoticed. */
export function EditorSource({
  content,
  edited,
  notice,
  onNoticeEnd,
}: EditorSourceProps) {
  const { label, icon: Icon } = SOURCES[content.kind];
  const name = "name" in content ? content.name : null;
  const endNotice = useEffectEvent(onNoticeEnd);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => endNotice(), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    // Beside the title there is no room for it in a narrow pane, so it gets its own row.
    <div className="order-last flex w-full min-w-0 items-center gap-2 @md/card-header:order-none @md/card-header:w-auto @md/card-header:flex-1">
      <Icon
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground"
      />
      <p className="flex min-w-0 text-muted-foreground">
        {/* The name gives way first; whether it is saved must stay readable. */}
        <span
          className={cn(
            "truncate",
            // "Not saved" says enough, and the strip is short.
            content.kind === "new" && edited && "sr-only",
          )}
          title={name ?? undefined}
        >
          {name === null ? (
            label
          ) : (
            <>
              <span className="sr-only">{label} </span>
              {name}
            </>
          )}
        </span>
        {edited && (
          <span className="shrink-0 whitespace-pre text-foreground">
            {content.kind === "new" ? (
              <>
                <span className="sr-only"> · </span>Not saved
              </>
            ) : (
              " · Modified"
            )}
          </span>
        )}
      </p>
      <div aria-live="polite" className="shrink-0">
        {notice && (
          <Badge
            asChild
            className="animate-in duration-200 fade-in-0 zoom-in-90"
          >
            <p>
              <CheckIcon aria-hidden="true" />
              <span aria-hidden="true">{notice.label}</span>
              <span className="sr-only">{notice.text}</span>
            </p>
          </Badge>
        )}
      </div>
    </div>
  );
}
