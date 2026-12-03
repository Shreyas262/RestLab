"use client";

import { SearchIcon } from "lucide-react";
import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_CATEGORIES, PUBLIC_APIS } from "../public-apis";
import { searchPublicApis } from "../search-public-apis";
import { ApiEntry } from "./public-api-entry";

/**
 * The search field, the category links, and the entries. With an empty query it renders
 * the full list, so the prerendered page is complete without JavaScript.
 */
export function PublicApiSearch() {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const results = searchPublicApis(PUBLIC_APIS, query);
  const categories = API_CATEGORIES.filter((category) =>
    results.some((api) => api.category === category.id),
  );
  const searching = query.trim() !== "";

  return (
    <>
      <div role="search" className="flex max-w-xl flex-col gap-2">
        <Label htmlFor={inputId}>Search APIs</Label>
        <div className="relative">
          <SearchIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={inputId}
            type="search"
            className="h-10 bg-card pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, topic, or URL, for example weather"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <p role="status" className="text-sm text-muted-foreground">
          {!searching
            ? `${PUBLIC_APIS.length} APIs`
            : results.length === 0
              ? `No APIs match “${query.trim()}”.`
              : `${results.length} of ${PUBLIC_APIS.length} APIs match.`}
        </p>
      </div>

      {categories.length > 0 && (
        <nav aria-label="Categories">
          <ul className="flex flex-wrap gap-2 text-sm">
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={`#${category.id}`}
                  className="inline-flex h-8 items-center rounded-lg border bg-card px-3 transition-colors hover:border-foreground/40 hover:bg-muted"
                >
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {categories.map((category) => (
        <section
          key={category.id}
          id={category.id}
          aria-labelledby={`${category.id}-heading`}
          className="flex flex-col gap-4"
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
    </>
  );
}
