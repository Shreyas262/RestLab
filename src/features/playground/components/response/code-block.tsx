import type { ReactNode, Ref } from "react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  label: string;
  ref?: Ref<HTMLPreElement>;
  className?: string;
  /**
   * Another number replaces the content as a whole. React adds elements to one that is on
   * the page one at a time, which takes many seconds for a large JSON body. The scroll
   * position belongs to the outer element, so it stays.
   */
  partCount?: number;
  children: ReactNode;
}

/** Scrolls inside itself so wide or long content never widens the page. Focusable so keyboard users can scroll it. */
export function CodeBlock({
  label,
  ref,
  className,
  partCount,
  children,
}: CodeBlockProps) {
  return (
    <pre
      ref={ref}
      // A plain <pre> cannot carry a name, so assistive technology may ignore the label.
      role="region"
      tabIndex={0}
      aria-label={label}
      className={cn(
        "relative max-h-[60vh] min-w-0 overflow-auto xl:max-h-none xl:min-h-40 xl:flex-1 rounded-md border bg-muted/40 p-3 font-mono text-xs leading-relaxed focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className,
      )}
    >
      <code key={partCount}>{children}</code>
    </pre>
  );
}
