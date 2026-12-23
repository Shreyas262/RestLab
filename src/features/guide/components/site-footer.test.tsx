import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { SiteFooter } from "./site-footer";

describe("site footer (FR-13)", () => {
  test("links to the guide, the directory, and the information pages", () => {
    render(<SiteFooter />);
    const nav = within(screen.getByRole("navigation", { name: "Footer" }));
    expect(
      nav
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Guide", "/guide"],
      ["Public APIs", "/apis"],
      ["FAQ", "/faq"],
      ["Privacy", "/privacy"],
      ["Run RestLab yourself", "/run-it-yourself"],
      ["GitHub", "https://github.com/Shreyas262/RestLab"],
    ]);
  });

  test("opens GitHub in a new tab and says so", () => {
    render(<SiteFooter />);
    const link = screen.getByRole("link", {
      name: "GitHub (opens in a new tab)",
    });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });
});
