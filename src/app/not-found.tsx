import type { Metadata } from "next";
import { PageLink } from "@/features/guide/content/prose";
import { GUIDE_PATH } from "@/features/guide/guide-topics";

export const metadata: Metadata = {
  title: "Page not found · RestLab",
};

/** Replaces the built-in page, which follows the system setting instead of the chosen theme. */
export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-3 p-4 sm:p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        There is no page at this address. It may have moved, or the link may
        have a typo.
      </p>
      <p>
        Go to the <PageLink href="/">playground</PageLink>, the{" "}
        <PageLink href={GUIDE_PATH}>guide</PageLink>, or the{" "}
        <PageLink href="/apis">public APIs</PageLink>.
      </p>
    </main>
  );
}
