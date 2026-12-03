import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode, type Ref } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PanelProps {
  title: string;
  icon: LucideIcon;
  /** Lets the owner move focus to the heading. */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Shown right after the title. */
  titleNote?: ReactNode;
  /** Shown at the end of the title strip. */
  actions?: ReactNode;
  /** Hides the content below `lg`, where the panel is stacked above the others. */
  collapsed?: boolean;
  children: ReactNode;
}

/** A titled container that sets one part of the playground apart from the canvas behind it. */
export function Panel({
  title,
  icon: Icon,
  titleRef,
  titleNote,
  actions,
  collapsed = false,
  children,
}: PanelProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <Card className="gap-0 py-0 shadow-xs">
        <CardHeader
          className={cn(
            "flex h-11 items-center gap-2 bg-muted",
            collapsed ? "lg:border-b" : "border-b [.border-b]:pb-0",
          )}
        >
          <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          <h2
            id={headingId}
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className="font-medium"
          >
            {title}
          </h2>
          {titleNote}
          {actions && (
            <div className="ml-auto flex items-center gap-2">{actions}</div>
          )}
        </CardHeader>
        <CardContent className={cn("py-4", collapsed && "max-lg:hidden")}>
          {children}
        </CardContent>
      </Card>
    </section>
  );
}
