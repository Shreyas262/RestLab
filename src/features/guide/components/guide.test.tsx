import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { GUIDE_TOPICS, guideHref, SHOWN_GUIDE_GROUPS } from "../guide-topics";
import { guideSources } from "../guide-sources";
import { INFO_PAGES } from "../info-pages";
import { findPublicApi, SAMPLE_PARAM } from "../public-apis";
import { GuideArticle } from "./guide-article";
import { GuideIndex } from "./guide-index";

const firstTopic = GUIDE_TOPICS[0];

function topicNav() {
  return within(screen.getByRole("navigation", { name: "Guide topics" }));
}

/** Both forms of the list are in the page; CSS, which jsdom doesn't apply, shows one of them. */
function topicLists() {
  const nav = screen.getByRole("navigation", { name: "Guide topics" });
  const narrow = nav.querySelector("details");
  const wide = narrow?.nextElementSibling;
  if (!narrow || !(wide instanceof HTMLElement)) {
    throw new Error("Expected a folded and an open topic list.");
  }
  return { narrow, wide };
}

function pagerNav() {
  return within(
    screen.getByRole("navigation", { name: "Previous and next topics" }),
  );
}

describe("guide index (FR-09)", () => {
  test("lists every topic in order, with its link and summary", () => {
    render(<GuideIndex />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Guide" }),
    ).toBeDefined();
    const links = topicNav().getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual(
      GUIDE_TOPICS.map((topic) => [topic.title, guideHref(topic.slug)]),
    );
    for (const topic of GUIDE_TOPICS) {
      expect(screen.getByText(topic.summary)).toBeDefined();
    }
  });

  test("shows each group with its introduction and its own topics", () => {
    render(<GuideIndex />);

    expect(
      topicNav()
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(SHOWN_GUIDE_GROUPS.map((group) => group.title));
    for (const group of SHOWN_GUIDE_GROUPS) {
      const section = within(screen.getByRole("region", { name: group.title }));
      expect(section.getByText(group.intro)).toBeDefined();
      expect(
        section.getAllByRole("link").map((link) => link.textContent),
      ).toEqual(group.topics.map((topic) => topic.title));
    }
  });

  test("links to the public API directory", () => {
    render(<GuideIndex />);
    expect(
      screen.getByRole("link", { name: "Public APIs" }).getAttribute("href"),
    ).toBe("/apis");
  });
});

describe("guide article (FR-09)", () => {
  test.each(GUIDE_TOPICS)(
    "$slug has a title, sections, and links only to existing pages",
    (topic) => {
      render(<GuideArticle topic={topic} />);

      const article = within(
        screen.getByRole("article", { name: topic.title }),
      );
      expect(
        article.getByRole("heading", { level: 1, name: topic.title }),
      ).toBeDefined();
      expect(
        article.getAllByRole("heading", { level: 2 }).length,
      ).toBeGreaterThan(0);

      const knownPaths = new Set([
        "/guide",
        "/apis",
        ...Object.values(INFO_PAGES).map(({ href }) => href),
        ...GUIDE_TOPICS.map((item) => guideHref(item.slug)),
      ]);
      const sourceUrls = guideSources(topic.slug).map((source) => source.url);
      for (const link of article.getAllByRole("link")) {
        if (sourceUrls.includes(link.getAttribute("href") ?? "")) continue;
        const url = new URL(
          link.getAttribute("href") ?? "",
          `http://test${guideHref(topic.slug)}`,
        );
        const sampleId = url.searchParams.get(SAMPLE_PARAM);
        if (url.pathname === "/" && sampleId !== null) {
          expect(findPublicApi(sampleId), sampleId).toBeDefined();
        } else {
          expect(knownPaths, url.pathname).toContain(url.pathname);
        }
      }
    },
  );

  test.each(GUIDE_TOPICS)(
    "$slug lists all of its sections, in order, and each link has its heading",
    (topic) => {
      render(<GuideArticle topic={topic} />);

      const links = within(
        screen.getByRole("navigation", { name: "On this page" }),
      ).getAllByRole("link");
      const headings = within(
        screen.getByRole("article", { name: topic.title }),
      ).getAllByRole("heading", { level: 2 });
      expect(
        links.map((link) => [link.getAttribute("href"), link.textContent]),
      ).toEqual(
        headings.map((heading) => [`#${heading.id}`, heading.textContent]),
      );
      for (const heading of headings) {
        expect(document.querySelectorAll(`[id="${heading.id}"]`)).toHaveLength(
          1,
        );
      }
    },
  );

  test.each(GUIDE_TOPICS.filter(({ slug }) => guideSources(slug).length > 0))(
    "$slug ties the concept to RestLab, offers a sample, and ends with its sources (ADR-052)",
    (topic) => {
      render(<GuideArticle topic={topic} />);

      const article = within(
        screen.getByRole("article", { name: topic.title }),
      );
      expect(
        article
          .getAllByRole("heading", { level: 2 })
          .slice(-2)
          .map((heading) => heading.textContent),
      ).toEqual(["In RestLab", "Sources"]);
      const hrefs = article
        .getAllByRole("link")
        .map((link) => link.getAttribute("href") ?? "");
      expect(hrefs.some((href) => href.startsWith(`/?${SAMPLE_PARAM}=`))).toBe(
        true,
      );
      for (const source of guideSources(topic.slug)) {
        expect(hrefs).toContain(source.url);
      }
    },
  );

  test("starts a group without a previous link and ends it without a next link", () => {
    for (const { topics } of SHOWN_GUIDE_GROUPS) {
      const start = render(<GuideArticle topic={topics[0]} />);
      expect(pagerNav().queryByRole("link", { name: /^Previous/ })).toBeNull();
      start.unmount();

      const end = render(<GuideArticle topic={topics[topics.length - 1]} />);
      expect(pagerNav().queryByRole("link", { name: /^Next/ })).toBeNull();
      end.unmount();
    }
  });

  test.each(["narrow", "wide"] as const)(
    "groups the %s topic list as on the hub",
    (form) => {
      render(<GuideArticle topic={firstTopic} />);
      const list = topicLists()[form];

      for (const group of SHOWN_GUIDE_GROUPS) {
        expect(
          within(within(list).getByRole("list", { name: group.title }))
            .getAllByRole("link")
            .map((link) => link.textContent),
        ).toEqual(group.topics.map((topic) => topic.title));
      }
    },
  );

  test.each(["narrow", "wide"] as const)(
    "marks the current topic in the %s topic list",
    (form) => {
      render(<GuideArticle topic={GUIDE_TOPICS[2]} />);
      const list = within(topicLists()[form]);

      for (const topic of GUIDE_TOPICS) {
        const link = list.getByRole("link", { name: topic.title });
        expect(link.getAttribute("aria-current")).toBe(
          topic === GUIDE_TOPICS[2] ? "page" : null,
        );
      }
      expect(
        list.getByRole("link", { name: "Guide" }).getAttribute("href"),
      ).toBe("/guide");
    },
  );

  test("the topic list for narrow screens starts folded up (ADR-052)", () => {
    render(<GuideArticle topic={firstTopic} />);

    const { narrow } = topicLists();
    expect(narrow.open).toBe(false);
    expect(narrow.querySelector("summary")?.textContent).toBe("Guide topics");
  });

  test("links the previous and next topics", () => {
    render(<GuideArticle topic={GUIDE_TOPICS[1]} />);

    expect(
      pagerNav()
        .getByRole("link", { name: `Previous: ${firstTopic.title}` })
        .getAttribute("href"),
    ).toBe(guideHref(firstTopic.slug));
    expect(
      pagerNav()
        .getByRole("link", { name: `Next: ${GUIDE_TOPICS[2].title}` })
        .getAttribute("href"),
    ).toBe(guideHref(GUIDE_TOPICS[2].slug));
  });
});
