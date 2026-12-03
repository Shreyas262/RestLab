import { ExternalLinkIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildFinalUrl } from "@/domain/request/build-url";
import { linkClass } from "../content/prose";
import { sampleHref, type PublicApi } from "../public-apis";

const KEY_LABELS: Readonly<Record<PublicApi["apiKey"], string>> = {
  none: "Not needed",
  optional: "Optional",
};

export function ApiEntry({ api }: { api: PublicApi }) {
  const sampleUrl = buildFinalUrl(api.sample.url, api.sample.params);

  return (
    <article
      aria-labelledby={`api-${api.id}`}
      className="flex h-full min-w-0 flex-col gap-3 rounded-xl bg-card p-4 text-sm shadow-xs ring-1 ring-foreground/10 transition-all hover:shadow-md hover:ring-foreground/30"
    >
      <h3 id={`api-${api.id}`} className="text-base font-medium">
        {api.name}
      </h3>
      <p>{api.description}</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">Base URL</dt>
        <dd className="font-mono break-all">{api.baseUrl}</dd>
        <dt className="text-muted-foreground">API key</dt>
        <dd>{KEY_LABELS[api.apiKey]}</dd>
        <dt className="text-muted-foreground">Browser-direct</dt>
        <dd>{api.browserDirect ? "Yes" : "No"}</dd>
        <dt className="text-muted-foreground">Last checked</dt>
        <dd>
          <time dateTime={api.lastChecked}>{api.lastChecked}</time>
        </dd>
        <dt className="text-muted-foreground">Sample</dt>
        <dd className="font-mono break-all">
          {api.sample.method} {sampleUrl}
        </dd>
      </dl>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
        <Button asChild>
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
          className={`${linkClass} inline-flex items-center gap-1.5`}
        >
          Documentation
          <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
        </a>
      </div>
    </article>
  );
}
