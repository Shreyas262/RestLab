import { render } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import ApisPage from "@/app/apis/page";
import GuidePage from "@/app/guide/page";
import GuideTopicPage from "@/app/guide/[topic]/page";
import NotFound from "@/app/not-found";
import { SiteHeader } from "@/features/guide/components/site-header";
import { GUIDE_TOPICS } from "@/features/guide/guide-topics";
import { findAccessibilityProblems } from "@/test/axe";

async function problemsOn(page: React.ReactNode) {
  render(
    <>
      <SiteHeader />
      {page}
    </>,
  );
  return findAccessibilityProblems();
}

describe("axe on the pages around the playground (NFR-06)", () => {
  test("guide table of contents", async () => {
    expect(await problemsOn(<GuidePage />)).toEqual([]);
  });

  test.each(GUIDE_TOPICS.map(({ slug }) => slug))(
    "guide topic %s",
    async (topic) => {
      const page = await GuideTopicPage({ params: Promise.resolve({ topic }) });
      expect(await problemsOn(page)).toEqual([]);
    },
  );

  test("public API directory", async () => {
    expect(await problemsOn(<ApisPage />)).toEqual([]);
  });

  test("not-found page", async () => {
    expect(await problemsOn(<NotFound />)).toEqual([]);
  });
});
