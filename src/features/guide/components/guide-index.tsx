import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { guideHref, SHOWN_GUIDE_GROUPS } from "../guide-topics";
import { linkClass } from "../content/prose";

export function GuideIndex() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Guide</h1>
        <p className="text-muted-foreground">
          Short pages on how to use RestLab and on the ideas behind REST APIs,
          one topic each. Start with the first if you&apos;re new, or jump to
          the one you need. To try a real API right away, open the{" "}
          <Link href="/apis" className={linkClass}>
            Public APIs
          </Link>{" "}
          directory.
        </p>
      </div>
      <nav aria-label="Guide topics" className="flex flex-col gap-8">
        {SHOWN_GUIDE_GROUPS.map((group) => (
          <section
            key={group.id}
            aria-labelledby={`guide-group-${group.id}`}
            className="flex flex-col gap-3"
          >
            <div className="flex flex-col gap-1">
              <h2
                id={`guide-group-${group.id}`}
                className="text-lg font-medium"
              >
                {group.title}
              </h2>
              <p className="text-sm text-muted-foreground">{group.intro}</p>
            </div>
            <ol className="flex flex-col gap-3">
              {group.topics.map((topic, index) => (
                <li
                  key={topic.slug}
                  className="group relative flex items-center gap-4 rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10 transition-all hover:shadow-md hover:ring-foreground/30"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted font-mono text-sm font-medium transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                  >
                    {index + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    {/* The link covers the whole card. */}
                    <Link
                      href={guideHref(topic.slug)}
                      className="self-start rounded-sm font-medium after:absolute after:inset-0 after:rounded-xl"
                    >
                      {topic.title}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {topic.summary}
                    </p>
                  </div>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  />
                </li>
              ))}
            </ol>
          </section>
        ))}
      </nav>
    </div>
  );
}
