import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import NotFound from "@/app/not-found";

test("the not-found page links to every main page (FR-08, FR-09)", () => {
  render(<NotFound />);

  expect(
    screen.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeDefined();
  expect(
    screen
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]),
  ).toEqual([
    ["playground", "/"],
    ["guide", "/guide"],
    ["public APIs", "/apis"],
  ]);
});
