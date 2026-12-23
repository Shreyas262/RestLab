import type { Metadata } from "next";
import { InfoArticle } from "@/features/guide/components/info-article";
import { Faq, FAQ_GROUPS } from "@/features/guide/content/pages/faq";
import { INFO_PAGES } from "@/features/guide/info-pages";

export const metadata: Metadata = {
  title: `${INFO_PAGES.faq.title} · RestLab`,
  description: INFO_PAGES.faq.summary,
};

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-page p-4 sm:p-8">
      <InfoArticle page={INFO_PAGES.faq} sections={FAQ_GROUPS}>
        <Faq />
      </InfoArticle>
    </main>
  );
}
