import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { GUIDE_CONTENT } from "../content";
import { linkClass, proseClass } from "../content/prose";
import {
  adjacentGuideTopics,
  guideHref,
  type GuideTopic,
} from "../guide-topics";
import { guideSources } from "../guide-sources";
import { GuideSourcesList, SOURCES_SECTION } from "./guide-sources-list";
import { GuideTopicList } from "./guide-topic-list";
import { SectionList } from "./section-list";

export function GuideArticle({ topic }: { topic: GuideTopic }) {
  const { Content, sections } = GUIDE_CONTENT[topic.slug];
  const sources = guideSources(topic.slug);
  const { previous, next } = adjacentGuideTopics(topic.slug);
  const listedSections =
    sources.length > 0 ? [...sections, SOURCES_SECTION] : sections;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,52rem)]">
      <GuideTopicList current={topic.slug} />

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
        <SectionList sections={listedSections} />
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
