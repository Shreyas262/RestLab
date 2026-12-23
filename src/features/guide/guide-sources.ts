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
  headers: [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title:
        'RFC 6648: Deprecating the "X-" Prefix and Similar Constructs in Application Protocols',
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc6648/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "HTTP Field Name Registry",
      publisher: "IANA",
      url: "https://www.iana.org/assignments/http-fields",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP headers",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers",
      lastChecked: "2026-12-23",
    },
  ],
  "json-and-media-types": [
    {
      kind: "primary",
      title:
        "RFC 8259: The JavaScript Object Notation (JSON) Data Interchange Format",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc8259/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 6838: Media Type Specifications and Registration Procedures",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc6838/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "Media Types",
      publisher: "IANA",
      url: "https://www.iana.org/assignments/media-types",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Working with JSON",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/JSON",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Media types (MIME types)",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types",
      lastChecked: "2026-12-23",
    },
  ],
  rest: [
    {
      kind: "primary",
      title:
        "Architectural Styles and the Design of Network-based Software Architectures, chapter 5: REST",
      publisher: "Roy T. Fielding, University of California, Irvine",
      url: "https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "REST",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/REST",
      lastChecked: "2026-12-23",
    },
  ],
  authentication: [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 7617: The 'Basic' HTTP Authentication Scheme",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc7617/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title:
        "RFC 6750: The OAuth 2.0 Authorization Framework: Bearer Token Usage",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc6750/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9700: Best Current Practice for OAuth 2.0 Security",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9700/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "HTTP Authentication Scheme Registry",
      publisher: "IANA",
      url: "https://www.iana.org/assignments/http-authschemes",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP authentication",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Authentication",
      lastChecked: "2026-12-23",
    },
  ],
  cors: [
    {
      kind: "primary",
      title: "Fetch Standard",
      publisher: "WHATWG",
      url: "https://fetch.spec.whatwg.org/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 6454: The Web Origin Concept",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc6454/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Cross-Origin Resource Sharing (CORS)",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Same-origin policy",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy",
      lastChecked: "2026-12-23",
    },
  ],
  "redirects-and-caching": [
    {
      kind: "primary",
      title: "RFC 9110: HTTP Semantics",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9110/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "primary",
      title: "RFC 9111: HTTP Caching",
      publisher: "IETF",
      url: "https://www.rfc-editor.org/info/rfc9111/",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Redirections in HTTP",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "HTTP caching",
      publisher: "MDN Web Docs",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching",
      lastChecked: "2026-12-23",
    },
  ],
  curl: [
    {
      kind: "primary",
      title: "curl manual page",
      publisher: "curl project",
      url: "https://curl.se/docs/manpage.html",
      lastChecked: "2026-12-23",
    },
    {
      kind: "companion",
      title: "Everything curl",
      publisher: "curl project",
      url: "https://everything.curl.dev/",
      lastChecked: "2026-12-23",
    },
  ],
};

export function guideSources(slug: GuideTopicSlug): readonly GuideSource[] {
  const sources: Readonly<Partial<Record<string, readonly GuideSource[]>>> =
    GUIDE_SOURCES;
  return sources[slug] ?? [];
}
