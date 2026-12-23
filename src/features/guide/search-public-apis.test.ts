import { describe, expect, test } from "vitest";
import { API_CATEGORIES, PUBLIC_APIS, type PublicApi } from "./public-apis";
import {
  countByCategory,
  countWithoutKey,
  filterPublicApis,
  NO_FILTERS,
  searchPublicApis,
} from "./search-public-apis";

function ids(apis: readonly PublicApi[]) {
  return apis.map((api) => api.id);
}

describe("searchPublicApis (FR-09)", () => {
  test("returns every API, in order, for an empty or blank query", () => {
    expect(searchPublicApis(PUBLIC_APIS, "")).toBe(PUBLIC_APIS);
    expect(searchPublicApis(PUBLIC_APIS, "   ")).toBe(PUBLIC_APIS);
  });

  test("matches the name regardless of case", () => {
    expect(ids(searchPublicApis(PUBLIC_APIS, "jsonPLACEHOLDER"))).toEqual([
      "jsonplaceholder",
    ]);
  });

  test("ignores accents", () => {
    expect(ids(searchPublicApis(PUBLIC_APIS, "pokeapi"))).toEqual(["pokeapi"]);
  });

  test("matches the description", () => {
    expect(ids(searchPublicApis(PUBLIC_APIS, "forecasts"))).toContain(
      "open-meteo",
    );
  });

  test("matches the category name", () => {
    const results = searchPublicApis(PUBLIC_APIS, "developer tools");
    expect(results.length).toBeGreaterThan(0);
    expect(ids(results)).toContain("github");
  });

  test("matches the base URL", () => {
    expect(ids(searchPublicApis(PUBLIC_APIS, "api.github.com"))).toEqual([
      "github",
    ]);
  });

  test("requires every word to match, in any order", () => {
    expect(ids(searchPublicApis(PUBLIC_APIS, "github  repositories"))).toEqual([
      "github",
    ]);
    expect(ids(searchPublicApis(PUBLIC_APIS, "repositories github"))).toEqual([
      "github",
    ]);
    expect(searchPublicApis(PUBLIC_APIS, "github weather")).toEqual([]);
  });

  test("returns nothing when no API matches", () => {
    expect(searchPublicApis(PUBLIC_APIS, "zzzz-no-such-api")).toEqual([]);
  });
});

describe("directory filters (FR-09)", () => {
  test("keeps every API when no filter is on", () => {
    expect(filterPublicApis(PUBLIC_APIS, NO_FILTERS)).toEqual(PUBLIC_APIS);
  });

  test("keeps the APIs of any chosen category", () => {
    const results = filterPublicApis(PUBLIC_APIS, {
      ...NO_FILTERS,
      categories: ["food", "animals"],
    });
    expect(new Set(results.map((api) => api.category))).toEqual(
      new Set(["food", "animals"]),
    );
  });

  test("leaves out APIs with an optional key", () => {
    const results = filterPublicApis(PUBLIC_APIS, {
      ...NO_FILTERS,
      noKeyOnly: true,
    });
    expect(ids(results)).not.toContain("github");
    expect(results.every((api) => api.apiKey === "none")).toBe(true);
  });

  test("combines the search, the categories, and the key filter", () => {
    const filters = {
      query: "cat",
      categories: ["animals"],
      noKeyOnly: false,
    } as const;
    expect(ids(filterPublicApis(PUBLIC_APIS, filters))).toContain("thecatapi");
    const noKey = filterPublicApis(PUBLIC_APIS, {
      ...filters,
      noKeyOnly: true,
    });
    expect(ids(noKey)).toContain("meowfacts");
    expect(ids(noKey)).not.toContain("thecatapi");
  });

  test("each count is what the list shows with that filter on", () => {
    for (const query of ["", "random", "zzzz-no-such-api"]) {
      for (const noKeyOnly of [false, true]) {
        const filters = {
          query,
          noKeyOnly,
          categories: ["developer" as const],
        };
        const counts = countByCategory(PUBLIC_APIS, filters);
        for (const { id } of API_CATEGORIES) {
          expect(counts.get(id)).toBe(
            filterPublicApis(PUBLIC_APIS, { ...filters, categories: [id] })
              .length,
          );
        }
        expect(countWithoutKey(PUBLIC_APIS, filters)).toBe(
          filterPublicApis(PUBLIC_APIS, { ...filters, noKeyOnly: true }).length,
        );
      }
    }
  });
});
