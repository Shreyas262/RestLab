import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PanelProps {
  title: string;
  /** Left out where the title is hidden. */
  icon?: LucideIcon;
  /** For a strip whose tabs already say what the panel holds. */
  titleHidden?: boolean;
  /** Shown right after the title. */
  titleNote?: ReactNode;
  /** Shown at the end of the title strip. */
  actions?: ReactNode;
  /** A strip below the content. */
  footer?: ReactNode;
  /** Hides the content below `lg`, where the panel is stacked above the others. */
  collapsed?: boolean;
  children: ReactNode;
}

/**
 * A titled container that sets one part of the playground apart from the canvas behind
 * it. From `xl`, where the panels are side by side, it fills the height it is given
 * and its content scrolls; stacked, it is as tall as its content.
 */
export function Panel({
  title,
  icon: Icon,
  titleHidden = false,
  titleNote,
  actions,
  footer,
  collapsed = false,
  children,
}: PanelProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="min-w-0 xl:h-full">
      <Card className="gap-0 py-0 shadow-xs xl:h-full">
        <CardHeader
          className={cn(
            "flex min-h-12 shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 bg-muted py-2",
            collapsed ? "lg:border-b" : "border-b [.border-b]:pb-2",
          )}
        >
          {Icon && (
            <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
          )}
          <h2
            id={headingId}
            className={titleHidden ? "sr-only" : "font-medium"}
          >
            {title}
          </h2>
          {titleNote}
          {actions && (
            <div className="ml-auto flex items-center gap-2">{actions}</div>
          )}
        </CardHeader>
        <CardContent
          className={cn(
            "py-4 xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:overflow-y-auto",
            collapsed && "max-lg:hidden",
          )}
        >
          {children}
        </CardContent>
        {footer && (
          <CardFooter className="shrink-0 bg-muted py-2">{footer}</CardFooter>
        )}
      </Card>
    </section>
  );
}
