import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API_CATEGORIES, PUBLIC_APIS } from "../public-apis";
import { PublicApiSearch } from "./public-api-search";

function searchBox() {
  return screen.getByRole("searchbox", { name: "Search APIs" });
}

function entryNames() {
  return screen
    .queryAllByRole("article")
    .map((article) => within(article).getByRole("heading").textContent);
}

function chip(name: string) {
  return screen.getByRole("button", { name: new RegExp(`^${name} \\d+$`) });
}

function chipCount(name: string) {
  return Number(chip(name).textContent.match(/\d+$/)?.[0]);
}

function status() {
  return screen.getByRole("status").textContent;
}

describe("public API search (FR-09)", () => {
  test("shows every API and category before a search", () => {
    render(<PublicApiSearch />);

    expect(screen.getByRole("search")).toBeDefined();
    expect(searchBox()).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe(
      `${PUBLIC_APIS.length} APIs`,
    );
    expect(screen.getAllByRole("article")).toHaveLength(PUBLIC_APIS.length);
    expect(screen.getAllByRole("region")).toHaveLength(API_CATEGORIES.length);
  });

  test("filters the entries as you type and announces the count", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "github");

    expect(entryNames()).toEqual(["GitHub REST API"]);
    expect(screen.getByRole("status").textContent).toBe(
      `1 of ${PUBLIC_APIS.length} APIs match.`,
    );
  });

  test("hides categories without matches, and keeps their chips", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "github");

    const regions = screen.getAllByRole("region");
    expect(regions.map((region) => region.getAttribute("id"))).toEqual([
      "developer",
    ]);
    expect(chipCount("Developer tools")).toBe(1);
    expect(chipCount("Animals")).toBe(0);
  });

  test("says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "  zzzz-no-such-api ");

    expect(screen.getByRole("status").textContent).toBe(
      "No APIs match “zzzz-no-such-api”.",
    );
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  test("shows everything again when the search is cleared", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "weather");
    await user.clear(searchBox());

    expect(screen.getAllByRole("article")).toHaveLength(PUBLIC_APIS.length);
    expect(screen.getByRole("status").textContent).toBe(
      `${PUBLIC_APIS.length} APIs`,
    );
  });

  test("keeps Try it links on matching entries", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "pokemon");

    expect(
      screen
        .getByRole("link", { name: "Try it with PokéAPI" })
        .getAttribute("href"),
    ).toBe("/?sample=pokeapi");
  });
});

describe("public API filters (FR-09)", () => {
  const animals = PUBLIC_APIS.filter((api) => api.category === "animals");
  const food = PUBLIC_APIS.filter((api) => api.category === "food");

  test("a category chip shows only its entries, and a second adds more", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);
    expect(chip("Animals").getAttribute("aria-pressed")).toBe("false");

    await user.click(chip("Animals"));
    expect(chip("Animals").getAttribute("aria-pressed")).toBe("true");
    expect(entryNames()).toEqual(animals.map((api) => api.name));
    expect(chipCount("Food and drink")).toBe(food.length);

    await user.click(chip("Food and drink"));
    expect(entryNames()).toHaveLength(animals.length + food.length);

    await user.click(chip("Animals"));
    await user.click(chip("Food and drink"));
    expect(entryNames()).toHaveLength(PUBLIC_APIS.length);
  });

  test("filters and search combine, and the status names the filters", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.click(chip("No key needed"));
    await user.click(chip("Animals"));
    const noKey = animals.filter((api) => api.apiKey === "none");
    expect(entryNames()).toEqual(noKey.map((api) => api.name));
    expect(chipCount("Animals")).toBe(noKey.length);
    expect(chipCount("No key needed")).toBe(noKey.length);
    expect(status()).toBe(
      `${noKey.length} of ${PUBLIC_APIS.length} APIs match. Filters: Animals; No key needed.`,
    );

    await user.type(searchBox(), "github");
    expect(status()).toBe(
      "No APIs match “github”. Filters: Animals; No key needed.",
    );
  });

  test("Clear filters appears with a filter, resets everything, and moves focus to the search", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();

    await user.type(searchBox(), "cat");
    await user.click(chip("Animals"));
    await user.click(chip("No key needed"));
    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(status()).toBe(`${PUBLIC_APIS.length} APIs`);
    expect(searchBox()).toHaveProperty("value", "");
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
    expect(document.activeElement).toBe(searchBox());
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  test("keeps both filters when two change before the next render", () => {
    render(<PublicApiSearch />);
    const chips = [chip("Animals"), chip("No key needed")];
    act(() => chips.forEach((button) => button.click()));
    expect(status()).toContain("Filters: Animals; No key needed.");
  });

  test("the empty result has its own Clear filters", async () => {
    const user = userEvent.setup();
    render(<PublicApiSearch />);

    await user.type(searchBox(), "zzzz-no-such-api");
    const buttons = screen.getAllByRole("button", { name: "Clear filters" });
    expect(buttons).toHaveLength(2);
    await user.click(buttons[1]);

    expect(entryNames()).toHaveLength(PUBLIC_APIS.length);
    expect(document.activeElement).toBe(searchBox());
  });
});

describe("filtering further down the directory (FR-09)", () => {
  const original = Object.getOwnPropertyDescriptor(
    Element.prototype,
    "scrollIntoView",
  );

  afterEach(() => {
    vi.restoreAllMocks();
    if (original) {
      Object.defineProperty(Element.prototype, "scrollIntoView", original);
    } else {
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    }
  });

  // jsdom has no layout, so the positions are given.
  function placeBarAndResults(barBottom: number, resultsTop: number) {
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      value: scrollIntoView,
      configurable: true,
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        return this.getAttribute("role") === "search"
          ? new DOMRect(0, 0, 0, barBottom)
          : new DOMRect(0, resultsTop, 0, 0);
      },
    );
    return scrollIntoView;
  }

  test("returns to the start of the results", async () => {
    const user = userEvent.setup();
    const scrollIntoView = placeBarAndResults(200, -3000);
    render(<PublicApiSearch />);
    await user.click(chip("Animals"));
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "start" });
  });

  test("does not scroll while the start is in view", async () => {
    const user = userEvent.setup();
    const scrollIntoView = placeBarAndResults(200, 216);
    render(<PublicApiSearch />);
    await user.click(chip("Animals"));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
