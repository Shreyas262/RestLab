import type { Metadata } from "next";
import { InfoArticle } from "@/features/guide/components/info-article";
import {
  Privacy,
  privacySections,
} from "@/features/guide/content/pages/privacy";
import { INFO_PAGES } from "@/features/guide/info-pages";

export const metadata: Metadata = {
  title: `${INFO_PAGES.privacy.title} · RestLab`,
  description: INFO_PAGES.privacy.summary,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-page p-4 sm:p-8">
      <InfoArticle page={INFO_PAGES.privacy} sections={privacySections}>
        <Privacy />
      </InfoArticle>
    </main>
  );
}
