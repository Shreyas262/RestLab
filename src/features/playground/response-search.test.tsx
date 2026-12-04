import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { NormalizedResponse } from "@/domain/response/model";
import { responseResult } from "@/execution/contract/result";
import { findAccessibilityProblems } from "@/test/axe";
import { makeResponse } from "@/test/fixtures/responses";
import { renderPlayground } from "./test-utils";

const JSON_BODY = '{"name":"Ada","tags":["ada","b"],"nested":{"name":"x"}}';

const jsonResponse = (rawBody = JSON_BODY) =>
  makeResponse({
    bodyClass: "json",
    contentType: "application/json",
    rawBody,
    parsedBody: JSON.parse(rawBody) as unknown,
    sizeBytes: rawBody.length,
  });
const textResponse = (rawBody: string) =>
  makeResponse({
    bodyClass: "text",
    contentType: "text/plain",
    rawBody,
    sizeBytes: rawBody.length,
  });

const searchButton = () =>
  screen.getByRole("button", { name: "Search in body" });
const field = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Find in body" });
const findBox = () => screen.queryByRole("search", { name: "Body" });
const count = () =>
  findBox()?.querySelector("[role=status]")?.textContent ?? null;
const responseTab = (name: "Body" | "Metadata") =>
  within(screen.getByRole("tablist", { name: "Response details" })).getByRole(
    "tab",
    { name },
  );
const scroller = () => screen.getByRole("region", { name: "Response body" });

/** Stands in for the Custom Highlight API, which jsdom does not have. */
class FakeHighlight {
  ranges: Range[];
  constructor(...ranges: Range[]) {
    this.ranges = ranges;
  }
}
const highlights = new Map<string, FakeHighlight>();
const marked = (name: "search-match" | "search-current") =>
  highlights.get(name)?.ranges.map(String) ?? [];

/** Where jsdom says that a match is. It has no layout. */
let matchTop = 0;

beforeEach(() => {
  matchTop = 0;
  vi.stubGlobal("Highlight", FakeHighlight);
  vi.stubGlobal("CSS", { highlights });
  Range.prototype.getBoundingClientRect = () =>
    new DOMRect(0, matchTop, 10, 10);
});

afterEach(() => {
  // While the stand-ins are still there, because unmounting removes the marks.
  cleanup();
  highlights.clear();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
});

async function renderResponse(response: NormalizedResponse) {
  const playground = renderPlayground();
  await playground.sendTo();
  await act(async () => playground.calls[0]?.settle(responseResult(response)));
  return playground;
}

async function renderSearch(response: NormalizedResponse, query: string) {
  const playground = await renderResponse(response);
  await playground.user.click(searchButton());
  await playground.user.keyboard(query);
  await waitFor(() => expect(count()).not.toBe(""));
  return playground;
}

describe("Search in the response body (FR-05)", () => {
  test("opens from its button with the field focused, and closes back to it", async () => {
    const { user } = await renderResponse(jsonResponse());
    expect(findBox()).toBeNull();
    expect(searchButton().title).toBe("Search in body");

    await user.click(searchButton());
    expect(document.activeElement).toBe(field());
    expect(searchButton().getAttribute("aria-expanded")).toBe("true");
    expect(await findAccessibilityProblems()).toEqual([]);

    await user.keyboard("{Escape}");
    expect(findBox()).toBeNull();
    expect(document.activeElement).toBe(searchButton());
  });

  test("marks every match and the current one, also across JSON tokens", async () => {
    await renderSearch(jsonResponse(), '"name": "');

    expect(count()).toBe("1 of 2");
    expect(marked("search-current")).toEqual(['"name": "']);
    expect(marked("search-match")).toEqual(['"name": "']);
  });

  test("waits for a pause in typing, and Enter does not wait", async () => {
    const { user } = await renderResponse(jsonResponse());
    await user.click(searchButton());

    fireEvent.change(field(), { target: { value: "ada" } });
    expect(marked("search-current")).toEqual([]);
    fireEvent.keyDown(field(), { key: "Enter" });

    expect(marked("search-current")).toEqual(["Ada"]);
    expect(count()).toBe("1 of 2");
  });

  test("moves with Enter, Shift+Enter, and the buttons, around the ends", async () => {
    const { user } = await renderSearch(textResponse("a1 a2 a3"), "a");
    expect(count()).toBe("1 of 3");

    await user.keyboard("{Enter}");
    expect(count()).toBe("2 of 3");
    await user.keyboard("{Shift>}{Enter}{Enter}{/Shift}");
    expect(count()).toBe("3 of 3");
    await user.click(screen.getByRole("button", { name: "Next match" }));
    expect(count()).toBe("1 of 3");
    await user.click(screen.getByRole("button", { name: "Previous match" }));
    expect(count()).toBe("3 of 3");
  });

  test("says when nothing is found, and when there are more than 1,000 matches", async () => {
    const { user } = await renderSearch(textResponse("e".repeat(1500)), "zzz");
    expect(count()).toBe("No results");
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Next match" })
        .disabled,
    ).toBe(true);

    await user.clear(field());
    expect(count()).toBe("");
    await user.keyboard("E");
    await waitFor(() => expect(count()).toBe("1 of 1,000+"));
    await user.keyboard("{Shift>}{Enter}{/Shift}");
    expect(count()).toBe("1,000 of 1,000+");
  });

  test("scrolls to a match, but not because a new response arrived", async () => {
    const { user, send, calls } = await renderResponse(textResponse("one two"));
    await user.click(searchButton());
    matchTop = 500;
    await user.keyboard("two{Enter}");
    expect(scroller().scrollTop).toBe(500);

    scroller().scrollTop = 7;
    await user.click(send());
    await act(async () =>
      calls[1]?.settle(responseResult(textResponse("two, two"))),
    );

    expect(count()).toBe("1 of 2");
    expect(marked("search-current")).toEqual(["two"]);
    expect(scroller().scrollTop).toBe(7);
  });

  test("keeps the search when another tab was shown, and removes the marks there", async () => {
    const { user } = await renderSearch(jsonResponse(), "ada");

    await user.click(responseTab("Metadata"));
    expect(screen.queryByRole("button", { name: "Search in body" })).toBeNull();
    expect(highlights.size).toBe(0);

    await user.click(responseTab("Body"));
    expect(field().value).toBe("ada");
    expect(count()).toBe("1 of 2");
  });

  test("closing removes the marks, and opening again selects the old text", async () => {
    const { user } = await renderSearch(jsonResponse(), "ada");
    await user.click(screen.getByRole("button", { name: "Close search" }));
    expect(highlights.size).toBe(0);

    await user.click(searchButton());
    expect(field().value).toBe("ada");
    expect(field().selectionEnd).toBe(3);
    expect(marked("search-current")).toEqual(["Ada"]);
  });

  test("without the Highlight API, frames the current match", async () => {
    vi.stubGlobal("Highlight", undefined);
    const frames = () => scroller().querySelectorAll("[data-search-frame]");
    const { user } = await renderSearch(textResponse("a a"), "a");

    expect(frames()).toHaveLength(1);
    expect(scroller().textContent).toBe("a a");
    await user.keyboard("{Escape}");
    expect(frames()).toHaveLength(0);
  });

  test("there is nothing to search in a binary body", async () => {
    await renderResponse(makeResponse({ bodyClass: "binary" }));
    expect(screen.queryByRole("button", { name: "Search in body" })).toBeNull();
  });
});

describe("Download the response body (FR-05, NFR-05)", () => {
  const saved: { name: string; blob: Blob }[] = [];

  beforeEach(() => {
    saved.length = 0;
    let blob = new Blob();
    Object.assign(URL, {
      createObjectURL: (created: Blob) => {
        blob = created;
        return "blob:test/1";
      },
      revokeObjectURL: () => {},
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push({ name: this.download, blob });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const download = () => screen.getByRole("button", { name: "Download body" });

  test("saves text as received, and never as a type a browser would open", async () => {
    const { user } = await renderResponse(jsonResponse());

    await user.click(download());

    expect(saved[0]?.name).toBe("response.json");
    expect(saved[0]?.blob.type).toBe("application/octet-stream");
    expect(await saved[0]?.blob.text()).toBe(JSON_BODY);
  });

  test.each([
    ["binary", "application/pdf", "response.pdf"],
    ["image", "image/png", "response.png"],
  ] as const)(
    "saves the bytes of a body of class %s",
    async (bodyClass, contentType, name) => {
      const { user } = await renderResponse(
        makeResponse({
          bodyClass,
          contentType,
          bodyBase64: "AP8B",
          sizeBytes: 3,
        }),
      );

      await user.click(download());

      expect(saved[0]?.name).toBe(name);
      expect(
        new Uint8Array((await saved[0]?.blob.arrayBuffer()) ?? []),
      ).toEqual(new Uint8Array([0, 255, 1]));
    },
  );

  test("there is no button for an empty body", async () => {
    await renderResponse(makeResponse());
    expect(screen.queryByRole("button", { name: "Download body" })).toBeNull();
  });
});
