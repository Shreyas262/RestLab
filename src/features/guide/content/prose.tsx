import Link from "next/link";
import { guideHref, type GuideTopicSlug } from "../guide-topics";

export const linkClass =
  "rounded-sm underline underline-offset-4 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

// Content components stay plain markup; spacing, lists, and tables are styled here once.
export const proseClass =
  "flex flex-col gap-4 leading-7 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-medium [&_h3]:font-medium [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_table]:w-full [&_table]:text-left [&_table]:text-sm [&_td]:border-t [&_td]:py-2 [&_td]:pr-3 [&_td]:align-top [&_th]:py-2 [&_th]:pr-3 [&_th]:align-top [&_th]:font-medium [&_tbody_th]:border-t [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6";

/** A section of a page: the id and the text of one of its h2 headings. */
export interface GuideSection {
  id: string;
  title: string;
}

export function Code({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em] break-words">
      {children}
    </code>
  );
}

export function Example({
  label,
  children,
}: {
  label: string;
  children: string;
}) {
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-sm text-muted-foreground">{label}</figcaption>
      {/* Wraps, because the keyboard cannot reach a block that scrolls sideways. */}
      <pre className="rounded-md border bg-muted/50 p-3 font-mono text-sm wrap-anywhere whitespace-pre-wrap">
        {children}
      </pre>
    </figure>
  );
}

export function TopicLink({
  slug,
  children,
}: {
  slug: GuideTopicSlug;
  children: React.ReactNode;
}) {
  return (
    <Link href={guideHref(slug)} className={linkClass}>
      {children}
    </Link>
  );
}

export function PageLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={linkClass}>
      {children}
    </Link>
  );
}
