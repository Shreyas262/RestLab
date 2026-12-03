import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import GuideTopicPage, {
  generateMetadata,
  generateStaticParams,
} from "@/app/guide/[topic]/page";
import { GUIDE_TOPICS } from "@/features/guide/guide-topics";
import { NOT_FOUND_ERROR } from "@/test/next-navigation";

function props(topic: string) {
  return {
    params: Promise.resolve({ topic }),
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("guide topic page (FR-09)", () => {
  test("prerenders every topic", () => {
    expect(generateStaticParams()).toEqual(
      GUIDE_TOPICS.map((topic) => ({ topic: topic.slug })),
    );
  });

  test("renders the requested topic", async () => {
    render(await GuideTopicPage(props("strategies-and-cors")));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Execution strategies and CORS",
      }),
    ).toBeDefined();
  });

  test("links to the install guide only where the proxy is off (ADR-039)", async () => {
    const link = () => screen.queryByRole("link", { name: /^install guide/ });
    const { unmount } = render(
      await GuideTopicPage(props("strategies-and-cors")),
    );
    expect(link()).toBeNull();
    unmount();

    vi.stubEnv("RESTLAB_PROXY", "off");
    render(await GuideTopicPage(props("strategies-and-cors")));

    expect(link()?.getAttribute("href")).toBe(
      "https://github.com/Shreyas262/RestLab#install",
    );
  });

  test("names the topic in the page title", async () => {
    expect((await generateMetadata(props("saved-templates"))).title).toBe(
      "Saved templates · Guide · RestLab",
    );
  });

  test("returns not found for an unknown topic", async () => {
    await expect(GuideTopicPage(props("missing"))).rejects.toThrow(
      NOT_FOUND_ERROR,
    );
  });
});
