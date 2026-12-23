import type { GuideConceptSlug, GuideTopicSlug } from "./guide-topics";

export interface GuideSource {
  /** A primary source defines the concept; a companion explains it. */
  kind: "primary" | "companion";
  title: string;
  publisher: string;
  url: string;
  /** ISO date on which the link was last opened and compared with the page. */
  lastChecked: string;
}

/** The sources of every concept page, primary sources first (ADR-052). */
export const GUIDE_SOURCES: Readonly<
  Record<GuideConceptSlug, readonly GuideSource[]>
> = {};

export function guideSources(slug: GuideTopicSlug): readonly GuideSource[] {
  const sources: Readonly<Partial<Record<string, readonly GuideSource[]>>> =
    GUIDE_SOURCES;
  return sources[slug] ?? [];
}
