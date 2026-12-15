import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import type { Ref } from "react";
import { Badge } from "@/components/ui/badge";
import { findPublicApi, sampleHref } from "@/features/guide/public-apis";

const SAMPLES = [
  { id: "jsonplaceholder", label: "List a user's posts" },
  { id: "pokeapi", label: "Look up a Pokémon" },
  { id: "open-meteo", label: "Check the weather" },
  { id: "httpbin", label: "Send a JSON body" },
] as const;

interface SampleLinksProps {
  /** Set on the first link, which gets focus after the response is cleared. */
  firstLinkRef?: Ref<HTMLAnchorElement>;
}

/** Requests to start from. Each link fills the editor and sends nothing (ADR-029). */
export function SampleLinks({ firstLinkRef }: SampleLinksProps) {
  return (
    <ul aria-label="Sample requests" className="grid gap-2 @md:grid-cols-2">
      {SAMPLES.map(({ id, label }, index) => {
        const api = findPublicApi(id);
        if (!api) return null;
        return (
          <li key={id}>
            <Link
              ref={index === 0 ? firstLinkRef : undefined}
              href={sampleHref(id)}
              className="group flex h-full items-center gap-3 rounded-lg border bg-background px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-sm"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-medium">{label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {api.name}
                </span>
              </span>
              <Badge variant="outline" className="font-mono">
                {api.sample.method}
              </Badge>
              <ArrowRightIcon
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
