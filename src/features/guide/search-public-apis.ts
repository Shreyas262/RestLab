import {
  API_CATEGORIES,
  type ApiCategoryId,
  type PublicApi,
} from "./public-apis";

export interface ApiFilters {
  query: string;
  /** Any of these. None means every category. */
  categories: readonly ApiCategoryId[];
  /** Leaves out APIs with an optional key too. */
  noKeyOnly: boolean;
}

export const NO_FILTERS: ApiFilters = {
  query: "",
  categories: [],
  noKeyOnly: false,
};

// Case and accents are ignored, so "pokemon" finds "PokéAPI".
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function searchableText(api: PublicApi): string {
  const category =
    API_CATEGORIES.find((item) => item.id === api.category)?.name ?? "";
  return normalize(
    [api.name, api.description, category, api.baseUrl].join(" "),
  );
}

/** Keeps the APIs whose name, description, category, or base URL contain every word of the query. */
export function searchPublicApis(
  apis: readonly PublicApi[],
  query: string,
): readonly PublicApi[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return apis;
  return apis.filter((api) => {
    const text = searchableText(api);
    return words.every((word) => text.includes(word));
  });
}

/** Keeps the APIs that match the search and every filter that is on. */
export function filterPublicApis(
  apis: readonly PublicApi[],
  { query, categories, noKeyOnly }: ApiFilters,
): readonly PublicApi[] {
  return searchPublicApis(apis, query).filter(
    (api) =>
      (categories.length === 0 || categories.includes(api.category)) &&
      (!noKeyOnly || api.apiKey === "none"),
  );
}

/**
 * How many APIs each category has for the search and the key filter. The other categories
 * are ignored, because choosing one more adds its entries to the list.
 */
export function countByCategory(
  apis: readonly PublicApi[],
  filters: ApiFilters,
): ReadonlyMap<ApiCategoryId, number> {
  const matches = filterPublicApis(apis, { ...filters, categories: [] });
  return new Map(
    API_CATEGORIES.map(({ id }) => [
      id,
      matches.filter((api) => api.category === id).length,
    ]),
  );
}

/** How many APIs need no key, for the search and the chosen categories. */
export function countWithoutKey(
  apis: readonly PublicApi[],
  filters: ApiFilters,
): number {
  return filterPublicApis(apis, { ...filters, noKeyOnly: true }).length;
}
