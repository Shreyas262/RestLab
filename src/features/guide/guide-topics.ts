export const GUIDE_PATH = "/guide";

const groups = [
  {
    id: "using-restlab",
    title: "Using RestLab",
    intro: "How to send requests, read responses, and save your work.",
    topics: [
      {
        slug: "first-request",
        title: "Send your first request",
        summary:
          "Choose a method, enter a URL, press Send, and read what comes back.",
      },
      {
        slug: "parameters-headers-body",
        title: "Parameters, headers, and body",
        summary:
          "Add query parameters, authentication, and headers, send a JSON or text body, and import or copy cURL commands.",
      },
      {
        slug: "reading-responses",
        title: "Read the response",
        summary:
          "What the status line, the Overview, Body, and Metadata tabs, and the error messages tell you.",
      },
      {
        slug: "strategies-and-cors",
        title: "Execution strategies and CORS",
        summary:
          "How requests leave your browser, why some APIs refuse them, and what you can do about it.",
      },
      {
        slug: "saved-templates",
        title: "Saved templates",
        summary:
          "Save requests in this browser, encrypt them with a passphrase, and know what that protects.",
      },
    ],
  },
  {
    id: "concepts",
    title: "Concepts",
    intro:
      "The ideas that REST APIs are built on, with links to the documents that define them.",
    topics: [
      {
        slug: "how-http-works",
        title: "How HTTP works",
        summary:
          "Clients, servers, and what a request and a response are made of.",
      },
      {
        slug: "urls-and-query-strings",
        title: "URLs and query strings",
        summary:
          "The parts of a URL, how parameters are written, and why some characters are encoded.",
      },
      {
        slug: "http-methods",
        title: "HTTP methods",
        summary:
          "What GET, POST, PUT, PATCH, and DELETE mean, and which requests are safe to repeat.",
      },
      {
        slug: "status-codes",
        title: "Status codes",
        summary:
          "What the three digits tell you, from 200 to 503, and what it means when there are none.",
      },
      {
        slug: "headers",
        title: "Headers",
        summary:
          "What headers are for, the ones you will meet most, and how names and values work.",
      },
      {
        slug: "json-and-media-types",
        title: "JSON and media types",
        summary:
          "How JSON is written, mistakes to avoid, and how each side knows the format of a body.",
      },
      {
        slug: "rest",
        title: "REST",
        summary:
          "Resources, representations, and what people mean when they call an API REST.",
      },
      {
        slug: "authentication",
        title: "Authentication",
        summary:
          "Basic, bearer tokens, and API keys, what 401 and 403 mean, and how to keep secrets safe.",
      },
      {
        slug: "cors",
        title: "CORS and the same-origin policy",
        summary:
          "Why browsers keep websites apart, how an API makes exceptions, and what CORS doesn't protect.",
      },
      {
        slug: "redirects-and-caching",
        title: "Redirects and caching",
        summary:
          "What happens when an address has moved, and when an answer comes from a stored copy.",
      },
      {
        slug: "curl",
        title: "cURL",
        summary:
          "How to read the commands in API documentation, and which options matter most.",
      },
    ],
  },
] as const;

type GroupData = (typeof groups)[number];

export type GuideTopic = GroupData["topics"][number];
export type GuideTopicSlug = GuideTopic["slug"];
export type GuideConceptSlug = Extract<
  GroupData,
  { id: "concepts" }
>["topics"][number]["slug"];

export interface GuideGroup {
  id: GroupData["id"];
  title: string;
  intro: string;
  topics: readonly GuideTopic[];
}

/** Both groups in reading order, also one that has no topics yet. */
export const GUIDE_GROUPS: readonly GuideGroup[] = groups;

/** The groups to show: a group stays hidden until it has a topic. */
export const SHOWN_GUIDE_GROUPS = GUIDE_GROUPS.filter(
  (group) => group.topics.length > 0,
);

export const GUIDE_TOPICS = GUIDE_GROUPS.flatMap((group) => group.topics);

export function findGuideTopic(slug: string): GuideTopic | undefined {
  return GUIDE_TOPICS.find((topic) => topic.slug === slug);
}

/** The topics before and after this one within its own group. */
export function adjacentGuideTopics(slug: GuideTopicSlug): {
  previous: GuideTopic | undefined;
  next: GuideTopic | undefined;
} {
  const topics =
    GUIDE_GROUPS.find((group) =>
      group.topics.some((topic) => topic.slug === slug),
    )?.topics ?? [];
  const index = topics.findIndex((topic) => topic.slug === slug);
  return { previous: topics[index - 1], next: topics[index + 1] };
}

export function guideHref(slug: GuideTopicSlug): string {
  return `${GUIDE_PATH}/${slug}`;
}
