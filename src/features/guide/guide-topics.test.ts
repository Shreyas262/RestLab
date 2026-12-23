import { describe, expect, test } from "vitest";
import {
  adjacentGuideTopics,
  findGuideTopic,
  GUIDE_GROUPS,
  GUIDE_PATH,
  GUIDE_TOPICS,
  guideHref,
  SHOWN_GUIDE_GROUPS,
} from "./guide-topics";

describe("guide topics (FR-09)", () => {
  test("covers the FR-09 topics in reading order", () => {
    expect(GUIDE_TOPICS.map((topic) => topic.slug)).toEqual([
      "first-request",
      "parameters-headers-body",
      "reading-responses",
      "strategies-and-cors",
      "saved-templates",
      "how-http-works",
      "urls-and-query-strings",
      "http-methods",
      "status-codes",
      "headers",
      "json-and-media-types",
      "rest",
      "authentication",
      "cors",
      "redirects-and-caching",
      "curl",
    ]);
  });

  test("gives every topic a URL-safe slug, a title, and a summary", () => {
    for (const topic of GUIDE_TOPICS) {
      expect(topic.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(topic.title.trim()).not.toBe("");
      expect(topic.summary.trim()).not.toBe("");
    }
  });

  test("has two groups in reading order, each with a title and an introduction", () => {
    expect(GUIDE_GROUPS.map((group) => group.title)).toEqual([
      "Using RestLab",
      "Concepts",
    ]);
    for (const group of GUIDE_GROUPS) {
      expect(group.intro.trim()).not.toBe("");
    }
  });

  test("uses each slug once across both groups", () => {
    const slugs = GUIDE_TOPICS.map((topic) => topic.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test("shows exactly the groups that have topics", () => {
    for (const group of GUIDE_GROUPS) {
      expect(SHOWN_GUIDE_GROUPS.includes(group), group.id).toBe(
        group.topics.length > 0,
      );
    }
  });

  test("previous and next stay within the group", () => {
    for (const { topics } of GUIDE_GROUPS) {
      topics.forEach((topic, index) => {
        expect(adjacentGuideTopics(topic.slug)).toEqual({
          previous: topics[index - 1],
          next: topics[index + 1],
        });
      });
    }
  });

  test("finds a topic by slug and ignores unknown slugs", () => {
    expect(findGuideTopic("saved-templates")?.title).toBe("Saved templates");
    expect(findGuideTopic("missing")).toBeUndefined();
  });

  test("builds topic links under the guide path", () => {
    expect(GUIDE_PATH).toBe("/guide");
    expect(guideHref("first-request")).toBe("/guide/first-request");
  });
});
