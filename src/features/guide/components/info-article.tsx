import type { ComponentProps, ReactNode } from "react";
import { proseClass } from "../content/prose";
import type { InfoPage } from "../info-pages";
import { SectionList } from "./section-list";

interface InfoArticleProps {
  page: InfoPage;
  sections: ComponentProps<typeof SectionList>["sections"];
  children: ReactNode;
}

export function InfoArticle({ page, sections, children }: InfoArticleProps) {
  return (
    <article
      aria-labelledby="info-page-title"
      className="max-w-[52rem] min-w-0 rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10 sm:p-8"
    >
      <h1
        id="info-page-title"
        className="mb-4 text-3xl font-semibold tracking-tight"
      >
        {page.title}
      </h1>
      <SectionList sections={sections} />
      <div className={proseClass}>{children}</div>
    </article>
  );
}
