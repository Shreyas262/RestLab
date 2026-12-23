import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import ApisPage from "@/app/apis/page";
import FaqPage from "@/app/faq/page";
import GuidePage from "@/app/guide/page";
import GuideTopicPage from "@/app/guide/[topic]/page";
import NotFound from "@/app/not-found";
import PrivacyPage from "@/app/privacy/page";
import RunItYourselfPage from "@/app/run-it-yourself/page";
import { SiteFooter } from "@/features/guide/components/site-footer";
import { SiteHeader } from "@/features/guide/components/site-header";
import { GUIDE_TOPICS } from "@/features/guide/guide-topics";
import { findAccessibilityProblems } from "@/test/axe";

async function problemsOn(page: React.ReactNode) {
  render(
    <>
      <SiteHeader />
      {page}
      <SiteFooter />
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

  test("public API directory with filters on, and with an empty result", async () => {
    const user = userEvent.setup();
    expect(await problemsOn(<ApisPage />)).toEqual([]);

    await user.click(screen.getByRole("button", { name: /^Animals/ }));
    await user.click(screen.getByRole("button", { name: /^No key needed/ }));
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.type(screen.getByRole("searchbox"), "zzzz-no-such-api");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(await findAccessibilityProblems()).toEqual([]);
  });

  test.each([
    ["privacy", PrivacyPage],
    ["questions and answers", FaqPage],
    ["run RestLab yourself", RunItYourselfPage],
  ])("%s page", async (_name, Page) => {
    expect(await problemsOn(<Page />)).toEqual([]);
  });

  test("not-found page", async () => {
    expect(await problemsOn(<NotFound />)).toEqual([]);
  });
});
