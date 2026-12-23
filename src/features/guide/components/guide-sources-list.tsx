import { ExternalLinkIcon } from "lucide-react";
import { linkClass, type GuideSection } from "../content/prose";
import type { GuideSource } from "../guide-sources";

export const SOURCES_SECTION: GuideSection = {
  id: "sources",
  title: "Sources",
};

export function GuideSourcesList({
  sources,
}: {
  sources: readonly GuideSource[];
}) {
  return (
    <>
      <h2 id={SOURCES_SECTION.id}>{SOURCES_SECTION.title}</h2>
      <ul>
        {sources.map((source) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              {source.title}
              <ExternalLinkIcon
                aria-hidden="true"
                className="ml-1 inline size-3.5"
              />{" "}
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <span className="block text-sm text-muted-foreground">
              {source.publisher} · Last checked{" "}
              <time dateTime={source.lastChecked}>{source.lastChecked}</time>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
