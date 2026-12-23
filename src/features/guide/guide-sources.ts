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
> = {
  "how-http-works": [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9112: HTTP/1.1",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9112/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9113: HTTP/2",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9113/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9114: HTTP/3",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9114/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Overview of HTTP",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP messages",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Messages",
      lastChecked: "2026-12-23",
    },
  ],
  "urls-and-query-strings": [
    {
      kind: "primary",
      title: "RFC 3986: Uniform Resource Identifier (URI): Generic Syntax",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc3986/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "URL Standard",
      publisher: "WHATWG",
      url: "https://url.spec.whatwg.org/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "What is a URL?",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Percent-encoding",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/Percent-encoding",
      lastChecked: "2026-12-23",
    },
  ],
  "http-methods": [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 5789: PATCH Method for HTTP",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc5789/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "HTTP Method Registry",
      publisher: "IANA",
      url: "https://www.iana.org/assignments/http-methods",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP request methods",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods",
      lastChecked: "2026-12-23",
    },
  ],
  "status-codes": [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 6585: Additional HTTP Status Codes",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc6585/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "HTTP Status Code Registry",
      publisher: "IANA",
      url: "https://www.iana.org/assignments/http-status-codes",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP response status codes",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status",
      lastChecked: "2026-12-23",
    },
  ],
};

export function guideSources(slug: GuideTopicSlug): readonly GuideSource[] {
  const sources: Readonly<Partial<Record<string, readonly GuideSource[]>>> =
    GUIDE_SOURCES;
  return sources[slug] ?? [];
}
