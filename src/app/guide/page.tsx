import type { Metadata } from "next";
import { GuideIndex } from "@/features/guide/components/guide-index";

export const metadata: Metadata = {
  title: "Guide · RestLab",
  description:
    "How to use RestLab, and the ideas behind REST APIs: HTTP, URLs, headers, JSON, and authentication.",
};

export default function GuidePage() {
  return (
    <main className="mx-auto max-w-page p-4 sm:p-8">
      <GuideIndex />
    </main>
  );
}
