import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buildFinalUrl } from "@/domain/request/build-url";
import { linkClass } from "../content/prose";
import { DIRECTORY_CHECKED, sampleHref, type PublicApi } from "../public-apis";

/** Keeps a focused link clear of the filter bar, whose height the directory sets (ADR-053). */
const BELOW_FILTER_BAR = "filter-bar-sticks:scroll-mt-(--filter-bar-height)";

export function ApiEntry({ api }: { api: PublicApi }) {
  const { method, url, params } = api.sample;
  const { pathname, search } = new URL(buildFinalUrl(url, params) ?? url);

  return (
    <article
      aria-labelledby={`api-${api.id}`}
      className="flex h-full min-w-0 flex-col gap-3 rounded-xl bg-card p-4 text-sm shadow-xs ring-1 ring-foreground/10 transition-all hover:shadow-md hover:ring-foreground/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`api-${api.id}`} className="text-base font-medium">
          {api.name}
        </h3>
        {api.apiKey === "optional" && (
          <Badge variant="secondary">Key optional</Badge>
        )}
      </div>
      <p className="flex items-start gap-2">
        <Badge variant="outline" className="font-mono">
          {method}
        </Badge>{" "}
        <span className="min-w-0 font-mono break-all">
          {pathname}
          {search}
        </span>
      </p>
      <p>{api.description}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">Base URL</dt>
        <dd className="font-mono break-all">{api.baseUrl}</dd>
        {api.lastChecked !== DIRECTORY_CHECKED && (
          <>
            <dt className="text-muted-foreground">Last checked</dt>
            <dd>
              <time dateTime={api.lastChecked}>{api.lastChecked}</time>
            </dd>
          </>
        )}
      </dl>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <Button asChild className={BELOW_FILTER_BAR}>
          <Link
            href={sampleHref(api.id)}
            aria-label={`Try it with ${api.name}`}
          >
            <PlayIcon aria-hidden="true" />
            Try it
          </Link>
        </Button>
        <a
          href={api.docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Documentation for ${api.name} (opens in a new tab)`}
          className={`${linkClass} inline-flex items-center gap-1.5 ${BELOW_FILTER_BAR}`}
        >
          Documentation
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        </a>
      </div>
    </article>
  );
}
