/** The pages beside the playground, guide, and directory. The footer links to them (ADR-054). */
export const INFO_PAGES = {
  faq: {
    href: "/faq",
    title: "Questions and answers",
    linkText: "FAQ",
    summary:
      "Why requests fail, where your data is, and the keyboard shortcuts.",
  },
  privacy: {
    href: "/privacy",
    title: "Privacy",
    linkText: "Privacy",
    summary: "What RestLab stores, where, and what reaches a server.",
  },
  install: {
    href: "/run-it-yourself",
    title: "Run RestLab yourself",
    linkText: "Run RestLab yourself",
    summary: "Install RestLab on your own computer to use the backend proxy.",
  },
} as const;

export type InfoPage = (typeof INFO_PAGES)[keyof typeof INFO_PAGES];
