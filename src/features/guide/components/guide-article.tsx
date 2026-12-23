import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { GUIDE_CONTENT } from "../content";
import { linkClass } from "../content/prose";
import {
  adjacentGuideTopics,
  GUIDE_PATH,
  guideHref,
  SHOWN_GUIDE_GROUPS,
  type GuideTopic,
} from "../guide-topics";
import { guideSources } from "../guide-sources";
import { GuideSourcesList, SOURCES_SECTION } from "./guide-sources-list";

// Content components stay plain markup; spacing and list styles for their elements are set here once.
const proseClass =
  "flex flex-col gap-4 leading-7 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-medium [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6";

export function GuideArticle({ topic }: { topic: GuideTopic }) {
  const { Content, sections } = GUIDE_CONTENT[topic.slug];
  const sources = guideSources(topic.slug);
  const { previous, next } = adjacentGuideTopics(topic.slug);
  const listedSections =
    sources.length > 0 ? [...sections, SOURCES_SECTION] : sections;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,52rem)]">
      <nav aria-label="Guide topics" className="text-sm lg:sticky lg:top-20">
        <p className="mb-2 px-2.5 font-medium">
          <Link href={GUIDE_PATH} className={linkClass}>
            Guide
          </Link>
        </p>
        {SHOWN_GUIDE_GROUPS.map((group) => (
          <div key={group.id} className="mt-3">
            <p
              id={`guide-group-${group.id}`}
              className="mb-1 px-2.5 text-xs font-medium text-muted-foreground"
            >
              {group.title}
            </p>
            <ol
              aria-labelledby={`guide-group-${group.id}`}
              className="flex flex-col gap-0.5"
            >
              {group.topics.map((item) => {
                const current = item.slug === topic.slug;
                return (
                  <li key={item.slug}>
                    <Link
                      href={guideHref(item.slug)}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "block rounded-lg px-2.5 py-1.5 transition-colors",
                        current
                          ? "bg-primary font-medium text-primary-foreground"
                          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                      )}
                    >
                      {item.title}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </nav>

      <article
        aria-labelledby="guide-topic-title"
        className="min-w-0 rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10 sm:p-8"
      >
        <h1
          id="guide-topic-title"
          className="mb-4 text-3xl font-semibold tracking-tight"
        >
          {topic.title}
        </h1>
        <nav
          aria-labelledby="guide-sections-title"
          className="mb-6 rounded-lg bg-muted/50 px-4 py-3 text-sm"
        >
          <p id="guide-sections-title" className="mb-1.5 font-medium">
            On this page
          </p>
          <ul className="flex flex-col gap-1.5 sm:block sm:columns-2">
            {listedSections.map((section) => (
              <li key={section.id} className="break-inside-avoid sm:py-0.5">
                <a href={`#${section.id}`} className={linkClass}>
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className={proseClass}>
          <Content />
          {sources.length > 0 && <GuideSourcesList sources={sources} />}
        </div>

        {(previous || next) && (
          <nav
            aria-label="Previous and next topics"
            className="mt-10 flex flex-wrap justify-between gap-4 border-t pt-4 text-sm"
          >
            {previous ? (
              <Link
                href={guideHref(previous.slug)}
                className={`${linkClass} inline-flex items-center gap-1.5`}
              >
                <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0" />
                Previous: {previous.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={guideHref(next.slug)}
                className={`${linkClass} inline-flex items-center gap-1.5`}
              >
                Next: {next.title}
                <ArrowRightIcon
                  aria-hidden="true"
                  className="size-4 shrink-0"
                />
              </Link>
            )}
          </nav>
        )}
      </article>
    </div>
  );
}
