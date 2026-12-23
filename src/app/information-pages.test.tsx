import { readFileSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import FaqPage from "@/app/faq/page";
import PrivacyPage from "@/app/privacy/page";
import RunItYourselfPage from "@/app/run-it-yourself/page";
import { GUIDE_TOPICS, guideHref } from "@/features/guide/guide-topics";
import { INFO_PAGES } from "@/features/guide/info-pages";

const PAGES = [
  [INFO_PAGES.privacy.title, PrivacyPage],
  [INFO_PAGES.faq.title, FaqPage],
  [INFO_PAGES.install.title, RunItYourselfPage],
] as const;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(PAGES)("information page: %s (FR-13)", (title, Page) => {
  test("lists all of its headings, in order", () => {
    render(<Page />);
    const article = within(screen.getByRole("article", { name: title }));
    const links = within(
      screen.getByRole("navigation", { name: "On this page" }),
    ).getAllByRole("link");
    const headings = article
      .getAllByRole("heading")
      .filter((heading) => heading.tagName !== "H1");

    expect(
      links.map((link) => [link.getAttribute("href"), link.textContent]),
    ).toEqual(
      headings.map((heading) => [`#${heading.id}`, heading.textContent]),
    );
    const ids = headings.map((heading) => heading.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test.each(["on", "off"])(
    "links only to existing pages, with the proxy %s",
    (proxy) => {
      vi.stubEnv("RESTLAB_PROXY", proxy);
      render(<Page />);
      const known = [
        "/guide",
        "/apis",
        ...Object.values(INFO_PAGES).map(({ href }) => href),
        ...GUIDE_TOPICS.map(({ slug }) => guideHref(slug)),
      ];
      for (const link of screen.getAllByRole("link")) {
        const href = link.getAttribute("href") ?? "";
        if (href.startsWith("#")) continue;
        if (href.startsWith("https://")) {
          expect(link.getAttribute("target")).toBe("_blank");
          expect(link.textContent).toContain("(opens in a new tab)");
        } else {
          expect(known).toContain(href);
        }
      }
    },
  );
});

describe("information page content (FR-13)", () => {
  test("the install commands are the ones in README.md, in the same order", () => {
    const install = readFileSync("README.md", "utf8")
      .split("\n## Install")[1]
      .split("\n## ")[0];
    const commands = [...install.matchAll(/```sh\r?\n([\s\S]*?)```/g)].map(
      ([, block]) =>
        block
          .trim()
          .split(/\r?\n/)
          .map((line) => line.trim()),
    );
    const { container } = render(<RunItYourselfPage />);

    expect(commands).toHaveLength(4);
    expect(
      [...container.querySelectorAll("pre")].map((block) =>
        block.textContent.split("\n"),
      ),
    ).toEqual(commands);
  });

  test("the FAQ gives the limits that the executors apply", () => {
    render(<FaqPage />);
    const text = screen.getByRole("article").textContent;
    expect(text).toContain("after 15 seconds");
    expect(text).toContain("30 seconds");
    expect(text).toContain("up to 5 MB, or 25 MB");
  });

  test.each([
    ["FAQ", FaqPage, "In this copy of RestLab it is on."],
    ["privacy page", PrivacyPage, "only when you choose Backend proxy."],
  ])("the %s says whether this site has the proxy", (_name, Page, on) => {
    const text = () => screen.getByRole("article").textContent;
    vi.stubEnv("RESTLAB_PROXY", "on");
    const { unmount } = render(<Page />);
    expect(text()).toContain(on);
    expect(text()).not.toContain("This site runs without");
    unmount();

    vi.stubEnv("RESTLAB_PROXY", "off");
    render(<Page />);
    expect(text()).toContain("This site runs without");
    expect(text()).not.toContain(on);
  });
});
