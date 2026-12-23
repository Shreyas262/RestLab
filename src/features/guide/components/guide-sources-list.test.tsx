import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { GuideSource } from "../guide-sources";
import { GuideSourcesList } from "./guide-sources-list";

const sources: readonly GuideSource[] = [
  {
    kind: "primary",
    title: "Example Standard",
    publisher: "Example Standards Body",
    url: "https://standards.example/one",
    lastChecked: "2026-12-01",
  },
  {
    kind: "companion",
    title: "Example Handbook",
    publisher: "Example Docs",
    url: "https://docs.example/two",
    lastChecked: "2026-12-02",
  },
];

test("lists each source with its publisher and date, opening in a new tab (ADR-052)", () => {
  render(<GuideSourcesList sources={sources} />);

  expect(screen.getByRole("heading", { level: 2, name: "Sources" }).id).toBe(
    "sources",
  );
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(sources.length);
  sources.forEach((source, index) => {
    const link = screen.getByRole("link", {
      name: `${source.title} (opens in a new tab)`,
    });
    expect(items[index].contains(link)).toBe(true);
    expect(link.getAttribute("href")).toBe(source.url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(items[index].textContent).toContain(source.publisher);
    expect(items[index].textContent).toContain(source.lastChecked);
  });
});
