import { describe, expect, test } from "vitest";
import { GUIDE_SOURCES, guideSources } from "./guide-sources";
import { GUIDE_GROUPS } from "./guide-topics";

const conceptSlugs =
  GUIDE_GROUPS.find((group) => group.id === "concepts")?.topics.map(
    (topic) => topic.slug,
  ) ?? [];

// These rules have nothing to check until the first concept page is added.
describe("guide sources (ADR-052)", () => {
  test("every concept, and nothing else, has sources", () => {
    expect(Object.keys(GUIDE_SOURCES).sort()).toEqual([...conceptSlugs].sort());
  });

  test("every concept starts with a primary source, and companions come last", () => {
    for (const slug of conceptSlugs) {
      const kinds = guideSources(slug).map((source) => source.kind);
      expect(kinds[0], slug).toBe("primary");
      expect(kinds.lastIndexOf("primary"), slug).toBe(
        kinds.filter((kind) => kind === "primary").length - 1,
      );
    }
  });

  test("every source has a title, a publisher, an HTTPS link, and a real date", () => {
    for (const source of conceptSlugs.flatMap(guideSources)) {
      expect(source.title.trim()).not.toBe("");
      expect(source.publisher.trim()).not.toBe("");
      expect(new URL(source.url).protocol, source.url).toBe("https:");
      const checked = new Date(`${source.lastChecked}T00:00:00Z`);
      expect(checked.toISOString().slice(0, 10)).toBe(source.lastChecked);
      expect(checked.getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  test("a topic about using RestLab has no sources", () => {
    expect(guideSources("first-request")).toEqual([]);
  });
});
