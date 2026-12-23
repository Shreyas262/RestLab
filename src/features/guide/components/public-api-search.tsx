"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  API_CATEGORIES,
  PUBLIC_APIS,
  type ApiCategoryId,
} from "../public-apis";
import {
  countByCategory,
  countWithoutKey,
  filterPublicApis,
  NO_FILTERS,
  type ApiFilters,
} from "../search-public-apis";
import { FilterChip } from "./filter-chip";
import { ApiEntry } from "./public-api-entry";

const NO_KEY_LABEL = "No key needed";

function statusText(filters: ApiFilters, matches: number): string {
  const query = filters.query.trim();
  const names: string[] = API_CATEGORIES.filter(({ id }) =>
    filters.categories.includes(id),
  ).map(({ name }) => name);
  if (filters.noKeyOnly) names.push(NO_KEY_LABEL);

  if (query === "" && names.length === 0) return `${PUBLIC_APIS.length} APIs`;

  const result =
    matches > 0
      ? `${matches} of ${PUBLIC_APIS.length} APIs match.`
      : query === ""
        ? "No APIs match."
        : `No APIs match “${query}”.`;
  // Semicolons, because some category names contain commas.
  return names.length > 0 ? `${result} Filters: ${names.join("; ")}.` : result;
}

/**
 * The filter bar and the entries. Without filters it renders the full list, so the
 * prerendered page is complete without JavaScript.
 */
export function PublicApiSearch() {
  const inputId = useId();
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState<ApiFilters>(NO_FILTERS);

  const results = filterPublicApis(PUBLIC_APIS, filters);
  const categoryCounts = countByCategory(PUBLIC_APIS, filters);
  const categories = API_CATEGORIES.filter((category) =>
    results.some((api) => api.category === category.id),
  );
  const filtering =
    filters.query.trim() !== "" ||
    filters.categories.length > 0 ||
    filters.noKeyOnly;

  // Takes a function, so changes that arrive before the next render do not undo each other.
  function changeFilters(change: (current: ApiFilters) => ApiFilters) {
    setFilters(change);
    // Further down the page, a shorter list would leave the user in the middle of it.
    const bar = barRef.current;
    const list = resultsRef.current;
    if (
      bar &&
      list &&
      list.getBoundingClientRect().top < bar.getBoundingClientRect().bottom
    ) {
      list.scrollIntoView({ block: "start" });
    }
  }

  function toggleCategory(id: ApiCategoryId) {
    changeFilters((current) => ({
      ...current,
      categories: current.categories.includes(id)
        ? current.categories.filter((item) => item !== id)
        : [...current.categories, id],
    }));
  }

  function clearFilters() {
    changeFilters(() => NO_FILTERS);
    // The button that was pressed goes away.
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-4 [--filter-bar-height:15.5rem] md:[--filter-bar-height:13rem] lg:[--filter-bar-height:10.5rem]">
      <div
        ref={barRef}
        role="search"
        className="z-30 -mx-4 flex flex-col gap-3 bg-canvas px-4 py-3 filter-bar-sticks:sticky filter-bar-sticks:top-14 filter-bar-sticks:border-b sm:-mx-8 sm:px-8"
      >
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:max-w-xl sm:flex-1">
            <Label htmlFor={inputId}>Search APIs</Label>
            <div className="relative">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                ref={inputRef}
                id={inputId}
                type="search"
                className="bg-card pl-9"
                value={filters.query}
                onChange={(event) => {
                  const query = event.target.value;
                  changeFilters((current) => ({ ...current, query }));
                }}
                placeholder="Name, topic, or URL, for example weather"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>
          <FilterChip
            label={NO_KEY_LABEL}
            count={countWithoutKey(PUBLIC_APIS, filters)}
            pressed={filters.noKeyOnly}
            onToggle={() =>
              changeFilters((current) => ({
                ...current,
                noKeyOnly: !current.noKeyOnly,
              }))
            }
          />
          {filtering && (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              <XIcon aria-hidden="true" />
              Clear filters
            </Button>
          )}
        </div>
        <div
          role="group"
          aria-label="Categories"
          className="flex flex-wrap gap-2"
        >
          {API_CATEGORIES.map(({ id, name }) => (
            <FilterChip
              key={id}
              label={name}
              count={categoryCounts.get(id) ?? 0}
              pressed={filters.categories.includes(id)}
              onToggle={() => toggleCategory(id)}
            />
          ))}
        </div>
      </div>

      <div
        ref={resultsRef}
        className="flex flex-col gap-8 filter-bar-sticks:scroll-mt-(--filter-bar-height)"
      >
        <div className="flex flex-col items-start gap-3">
          <p
            role="status"
            className="max-w-full text-sm wrap-anywhere text-muted-foreground"
          >
            {statusText(filters, results.length)}
          </p>
          {results.length === 0 && (
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        {categories.map((category) => (
          <section
            key={category.id}
            id={category.id}
            aria-labelledby={`${category.id}-heading`}
            className="flex flex-col gap-4 filter-bar-sticks:scroll-mt-(--filter-bar-height)"
          >
            <h2 id={`${category.id}-heading`} className="text-lg font-medium">
              {category.name}
            </h2>
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {results
                .filter((api) => api.category === category.id)
                .map((api) => (
                  <li key={api.id}>
                    <ApiEntry api={api} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
