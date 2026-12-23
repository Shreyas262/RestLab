import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { linkClass } from "../content/prose";
import {
  GUIDE_PATH,
  guideHref,
  SHOWN_GUIDE_GROUPS,
  type GuideTopicSlug,
} from "../guide-topics";

/**
 * The list is rendered twice and CSS shows one: folded up above the article on
 * narrow screens, open beside it on wide ones. A single `<details>` can't be
 * open on wide screens only without client JavaScript.
 */
export function GuideTopicList({ current }: { current: GuideTopicSlug }) {
  return (
    <nav
      aria-label="Guide topics"
      className="text-sm lg:sticky lg:top-20 lg:-m-1 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:p-1"
    >
      <details className="group rounded-xl bg-card shadow-xs ring-1 ring-foreground/10 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3 font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
          Guide topics
          <ChevronDownIcon
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="px-1.5 pt-2 pb-3">
          <TopicLinks current={current} idPrefix="guide-list-narrow" />
        </div>
      </details>
      <div className="hidden lg:block">
        <TopicLinks current={current} idPrefix="guide-list-wide" />
      </div>
    </nav>
  );
}

function TopicLinks({
  current,
  idPrefix,
}: {
  current: GuideTopicSlug;
  idPrefix: string;
}) {
  return (
    <>
      <p className="mb-2 px-2.5 font-medium">
        <Link href={GUIDE_PATH} className={linkClass}>
          Guide
        </Link>
      </p>
      {SHOWN_GUIDE_GROUPS.map((group) => (
        <div key={group.id} className="mt-3">
          <p
            id={`${idPrefix}-${group.id}`}
            className="mb-1 px-2.5 text-xs font-medium text-muted-foreground"
          >
            {group.title}
          </p>
          <ol
            aria-labelledby={`${idPrefix}-${group.id}`}
            className="flex flex-col gap-0.5"
          >
            {group.topics.map((topic) => (
              <li key={topic.slug}>
                <Link
                  href={guideHref(topic.slug)}
                  aria-current={topic.slug === current ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-2.5 py-1.5 transition-colors",
                    topic.slug === current
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                  )}
                >
                  {topic.title}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}
