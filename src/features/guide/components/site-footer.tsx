import { ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { linkClass } from "../content/prose";
import { GUIDE_PATH } from "../guide-topics";
import { INFO_PAGES } from "../info-pages";
import { REPOSITORY_URL } from "../repository";

const FOOTER_LINKS = [
  { href: GUIDE_PATH, label: "Guide" },
  { href: "/apis", label: "Public APIs" },
  ...[INFO_PAGES.faq, INFO_PAGES.privacy, INFO_PAGES.install].map(
    ({ href, linkText }) => ({ href, label: linkText }),
  ),
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-background text-sm">
      <div className="mx-auto flex max-w-page flex-col gap-4 px-4 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">RestLab</span> · A
          REST API playground in your browser.
        </p>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap">
            {FOOTER_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={REPOSITORY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub (opens in a new tab)"
                className={`${linkClass} inline-flex items-center gap-1.5`}
              >
                GitHub
                <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
