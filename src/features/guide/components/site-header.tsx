import {
  BookOpenIcon,
  FlaskConicalIcon,
  GlobeIcon,
  SquareTerminalIcon,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeMenu } from "@/features/theme/theme-menu";
import { GUIDE_PATH } from "../guide-topics";
import { REPOSITORY_URL } from "../repository";
import { GitHubIcon } from "./github-icon";
import { NavLink } from "./nav-link";

const NAV_ITEMS = [
  { href: "/", label: "Playground", icon: SquareTerminalIcon },
  { href: GUIDE_PATH, label: "Guide", icon: BookOpenIcon },
  { href: "/apis", label: "Public APIs", icon: GlobeIcon },
] as const;

export function SiteHeader() {
  return (
    // Two rows on phones would cover too much of the screen, so it only sticks from `sm`.
    <header className="z-40 border-b bg-background/85 backdrop-blur-md sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:h-[calc(3.5rem-1px)] sm:flex-nowrap sm:px-8 sm:py-0">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-sm text-base font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-transform duration-200 group-hover:-rotate-6">
            <FlaskConicalIcon aria-hidden="true" className="size-4.5" />
          </span>
          RestLab
        </Link>
        <nav
          aria-label="Main"
          className="order-last w-full sm:order-none sm:w-auto"
        >
          <ul className="flex gap-1 text-sm">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <NavLink href={href}>
                  <Icon
                    aria-hidden="true"
                    className="size-4 max-[22rem]:hidden"
                  />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button asChild variant="ghost" size="icon">
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="RestLab on GitHub (opens in a new tab)"
              title="RestLab on GitHub"
            >
              <GitHubIcon />
            </a>
          </Button>
          <ThemeMenu />
        </div>
      </div>
    </header>
  );
}
