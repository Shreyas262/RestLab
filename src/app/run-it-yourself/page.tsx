import type { Metadata } from "next";
import { InfoArticle } from "@/features/guide/components/info-article";
import {
  RunItYourself,
  runItYourselfSections,
} from "@/features/guide/content/pages/run-it-yourself";
import { INFO_PAGES } from "@/features/guide/info-pages";

export const metadata: Metadata = {
  title: `${INFO_PAGES.install.title} · RestLab`,
  description: INFO_PAGES.install.summary,
};

export default function RunItYourselfPage() {
  return (
    <main className="mx-auto max-w-page p-4 sm:p-8">
      <InfoArticle page={INFO_PAGES.install} sections={runItYourselfSections}>
        <RunItYourself />
      </InfoArticle>
    </main>
  );
}
