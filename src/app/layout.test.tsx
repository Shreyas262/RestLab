import { renderToString } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import RootLayout from "@/app/layout";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "geist" }),
  Geist_Mono: () => ({ variable: "geist-mono" }),
}));

describe("root layout (FR-13)", () => {
  test("puts the footer after every page", () => {
    const html = renderToString(
      <RootLayout>
        <main>Page</main>
      </RootLayout>,
    );
    expect(html.indexOf("</main>")).toBeGreaterThan(-1);
    expect(html.indexOf("<footer")).toBeGreaterThan(html.indexOf("</main>"));
  });
});
