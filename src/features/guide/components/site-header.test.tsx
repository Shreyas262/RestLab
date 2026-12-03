import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { navigation } from "@/test/next-navigation";
import { SiteHeader } from "./site-header";

function mainNav() {
  return within(screen.getByRole("navigation", { name: "Main" }));
}

describe("site header (FR-09)", () => {
  test("links the RestLab name to the playground", () => {
    render(<SiteHeader />);
    expect(
      screen.getByRole("link", { name: "RestLab" }).getAttribute("href"),
    ).toBe("/");
  });

  test("lists the Playground, Guide, and Public APIs pages", () => {
    render(<SiteHeader />);
    expect(
      mainNav()
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Playground", "/"],
      ["Guide", "/guide"],
      ["Public APIs", "/apis"],
    ]);
  });

  test("has the theme menu (FR-08)", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("button", { name: "Theme" })).toBeDefined();
  });

  test("links to the repository in a new tab", () => {
    render(<SiteHeader />);
    const link = screen.getByRole("link", {
      name: "RestLab on GitHub (opens in a new tab)",
    });
    expect(link.getAttribute("href")).toBe(
      "https://github.com/Shreyas262/RestLab",
    );
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  test("marks Guide as the current page on a guide topic", () => {
    navigation.pathname = "/guide/first-request";
    render(<SiteHeader />);
    expect(
      mainNav()
        .getByRole("link", { name: "Guide" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      mainNav()
        .getByRole("link", { name: "Playground" })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });

  test("marks the playground as the current page on /", () => {
    render(<SiteHeader />);
    expect(
      mainNav()
        .getByRole("link", { name: "Playground" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      mainNav()
        .getByRole("link", { name: "Public APIs" })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });

  test("marks Public APIs as the current page on /apis", () => {
    navigation.pathname = "/apis";
    render(<SiteHeader />);
    expect(
      mainNav()
        .getByRole("link", { name: "Public APIs" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      mainNav()
        .getByRole("link", { name: "Playground" })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });
});
