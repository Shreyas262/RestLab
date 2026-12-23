import { ExternalLinkIcon } from "lucide-react";
import { REPOSITORY_URL } from "../../repository";
import {
  Code,
  Example,
  linkClass,
  TopicLink,
  type GuideSection,
} from "../prose";

export const runItYourselfSections: readonly GuideSection[] = [
  { id: "why", title: "Why run it yourself" },
  { id: "what-you-need", title: "What you need" },
  { id: "install-and-start", title: "Install and start" },
  { id: "use-the-proxy", title: "Use the proxy" },
  { id: "good-to-know", title: "Good to know" },
  { id: "update", title: "Update" },
];

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
    >
      {children}
      <ExternalLinkIcon aria-hidden="true" className="ml-1 inline size-3.5" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** The steps and commands are also in README.md, and a test compares the commands. */
export function RunItYourself() {
  return (
    <>
      <h2 id="why">Why run it yourself</h2>
      <p>
        Many APIs don&apos;t allow requests from web pages. The backend proxy
        gets around that by sending the request from a server. The public site
        has no proxy, because the rules of its host, Vercel, don&apos;t allow
        one. On your own computer, RestLab comes with it.{" "}
        <TopicLink slug="strategies-and-cors">
          Execution strategies and CORS
        </TopicLink>{" "}
        compares the two ways to send.
      </p>

      <h2 id="what-you-need">What you need</h2>
      <p>
        <ExternalLink href="https://git-scm.com/downloads">Git</ExternalLink>{" "}
        and <ExternalLink href="https://nodejs.org/">Node.js</ExternalLink> 20.9
        or later, which includes npm. The commands are the same on Windows,
        macOS, and Linux.
      </p>

      <h2 id="install-and-start">Install and start</h2>
      <Example label="1. Download RestLab and install its packages">
        {`git clone ${REPOSITORY_URL}.git
cd RestLab
npm install`}
      </Example>
      <Example label="2. Build it, once and again after an update">
        npm run build
      </Example>
      <Example label="3. Start it">npx next start -H 127.0.0.1</Example>
      <p>
        Then open <Code>http://localhost:3000</Code>. Press <Code>Ctrl</Code>+
        <Code>C</Code> in the terminal to stop RestLab, and run step 3 again to
        start it next time.
      </p>

      <h2 id="use-the-proxy">Use the proxy</h2>
      <p>
        At the bottom of the request panel, set Send from to Backend proxy. It
        reaches public addresses on ports 80 and 443. For a server on your own
        computer or network, use Browser-direct.
      </p>

      <h2 id="good-to-know">Good to know</h2>
      <ul>
        <li>
          <strong>
            Keep <Code>-H 127.0.0.1</Code>.
          </strong>{" "}
          It makes RestLab reachable only from your computer. Without it, other
          devices on your network may be able to open RestLab and use your
          proxy.
        </li>
        <li>
          <strong>Port 3000 is taken?</strong> Add another port, such as{" "}
          <Code>-p 3001</Code>, and open that address instead.
        </li>
        <li>
          <strong>Use the same address every time.</strong> The browser keeps
          saved templates separately for each address and port.
        </li>
        <li>
          <strong>The proxy is meant for your own computer.</strong> Before you
          put it on a server that others can reach, read section 6.7 of the{" "}
          <ExternalLink
            href={`${REPOSITORY_URL}/blob/main/docs/API_INTEGRATION.md`}
          >
            integration rules
          </ExternalLink>
          .
        </li>
      </ul>

      <h2 id="update">Update</h2>
      <p>Stop RestLab, run these, and start it again:</p>
      <Example label="Update RestLab">
        {`git pull
npm install
npm run build`}
      </Example>
    </>
  );
}
