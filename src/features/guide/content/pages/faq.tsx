import type { ReactNode } from "react";
import {
  LARGE_FILE_MAX_BYTES,
  LARGE_FILE_TIMEOUT_MS,
  MAX_RESPONSE_BYTES,
  REQUEST_TIMEOUT_MS,
} from "@/execution/limits";
import { isProxyAvailable } from "@/execution/proxy-availability";
import { INFO_PAGES } from "../../info-pages";
import { Code, PageLink, TopicLink, type GuideSection } from "../prose";

const seconds = (ms: number) => `${ms / 1000} seconds`;
const megabytes = (bytes: number) => `${bytes / 1024 / 1024} MB`;

interface Question extends GuideSection {
  Answer: () => ReactNode;
}

export const FAQ_GROUPS: readonly (GuideSection & {
  items: readonly Question[];
})[] = [
  {
    id: "requests-that-fail",
    title: "Requests that fail",
    items: [
      {
        id: "works-in-curl",
        title: "Why does a request fail here but work in curl or Postman?",
        Answer: () => (
          <p>
            Usually because of CORS. A browser lets a web page read a response
            only if the API allows it, and tools outside the browser don&apos;t
            have that rule. The failure is then <Code>NETWORK_ERROR</Code>, the
            same as for a server that can&apos;t be reached.{" "}
            <TopicLink slug="strategies-and-cors">
              Execution strategies and CORS
            </TopicLink>{" "}
            lists what to check and how to get around it.
          </p>
        ),
      },
      {
        id: "timed-out",
        title: "Why did my request time out?",
        Answer: () => (
          <p>
            RestLab stops a request after {seconds(REQUEST_TIMEOUT_MS)}, the
            download included. A PDF or ZIP file sent browser-direct has{" "}
            {seconds(LARGE_FILE_TIMEOUT_MS)}. The limits can&apos;t be changed,
            so ask the API for less data if you can, for example with a page
            size.
          </p>
        ),
      },
      {
        id: "too-large",
        title: "Why is the response too large?",
        Answer: () => (
          <p>
            RestLab reads up to {megabytes(MAX_RESPONSE_BYTES)}, or{" "}
            {megabytes(LARGE_FILE_MAX_BYTES)} for a PDF or ZIP file sent
            browser-direct. Many APIs have a parameter that limits how much they
            return.{" "}
            <TopicLink slug="reading-responses">Read the response</TopicLink>{" "}
            describes this and the other messages.
          </p>
        ),
      },
      {
        id: "blocked-address",
        title: "Why is an address blocked?",
        Answer: () => (
          <p>
            <Code>DESTINATION_BLOCKED</Code> comes from the backend proxy. It
            calls only public addresses on ports 80 and 443, so that nobody can
            use it to reach a private network. For <Code>localhost</Code>, a
            company network, or another port, set Send from to Browser-direct.
          </p>
        ),
      },
      {
        id: "http-and-localhost",
        title:
          "Why can't I call an http address or localhost from the public site?",
        Answer: () => (
          <>
            <p>
              A page opened over <Code>https</Code> may not call an{" "}
              <Code>http</Code> address. The browser blocks it before anything
              is sent. Use the <Code>https</Code> address if the API has one.
            </p>
            <p>
              <Code>http://localhost</Code> is an exception to that rule, but
              your server still has to allow RestLab through CORS. Some
              browsers, such as Chrome, also ask you before a public site may
              reach your computer or your local network. If it still fails,{" "}
              <PageLink href={INFO_PAGES.install.href}>
                run RestLab yourself
              </PageLink>
              : it then opens over <Code>http</Code> on your own computer.{" "}
              <TopicLink slug="cors">CORS and the same-origin policy</TopicLink>{" "}
              explains what your server has to answer.
            </p>
          </>
        ),
      },
      {
        id: "proxy-switched-off",
        title: "Why is Backend proxy switched off?",
        Answer: () => (
          <p>
            {isProxyAvailable()
              ? "In this copy of RestLab it is on. It is off on the public site,"
              : "This site runs without it,"}{" "}
            because the rules of its host, Vercel, don&apos;t allow proxies. The
            proxy works when you{" "}
            <PageLink href={INFO_PAGES.install.href}>
              run RestLab yourself
            </PageLink>
            .
          </p>
        ),
      },
    ],
  },
  {
    id: "templates-and-history",
    title: "Templates and history",
    items: [
      {
        id: "where-are-my-templates",
        title: "Where are my templates?",
        Answer: () => (
          <p>
            In the browser you saved them with, and only for the address you
            used. Another browser, another device, a private window, or another
            port has its own list. Clearing the site data deletes them.{" "}
            <TopicLink slug="saved-templates">Saved templates</TopicLink> and{" "}
            <PageLink href={INFO_PAGES.privacy.href}>Privacy</PageLink> say
            more.
          </p>
        ),
      },
      {
        id: "forgotten-passphrase",
        title: "Can I recover a forgotten passphrase?",
        Answer: () => (
          <p>
            No. The passphrase is never stored, and without it nobody can
            decrypt the template, not even RestLab. You can only delete the
            template and save the request again. The{" "}
            <TopicLink slug="saved-templates">guide</TopicLink> explains how
            encryption works.
          </p>
        ),
      },
      {
        id: "history-gone",
        title: "Why is my history gone?",
        Answer: () => (
          <p>
            The history is kept in memory only, because requests often contain
            keys and tokens. It holds the last 50 requests until you reload or
            close the page. Locking or deleting an encrypted template also
            removes what you sent from it. To keep a request,{" "}
            <TopicLink slug="saved-templates">save it as a template</TopicLink>.
          </p>
        ),
      },
    ],
  },
  {
    id: "using-restlab",
    title: "Using RestLab",
    items: [
      {
        id: "keyboard-shortcuts",
        title: "Which keyboard shortcuts are there?",
        Answer: () => (
          <>
            <table>
              <thead>
                <tr>
                  <th scope="col">Where</th>
                  <th scope="col">Keys</th>
                  <th scope="col">What happens</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Request editor</th>
                  <td>
                    <Code>Ctrl</Code>+<Code>Enter</Code>, or <Code>⌘</Code>+
                    <Code>Enter</Code> on a Mac
                  </td>
                  <td>Send the request</td>
                </tr>
                <tr>
                  <th scope="row">Find box in the response</th>
                  <td>
                    <Code>Enter</Code> or <Code>Shift</Code>+<Code>Enter</Code>
                  </td>
                  <td>Go to the next or previous match</td>
                </tr>
                <tr>
                  <th scope="row">Find box in the response</th>
                  <td>
                    <Code>Escape</Code>
                  </td>
                  <td>Close the find box</td>
                </tr>
                <tr>
                  <th scope="row">Divider between the panels</th>
                  <td>
                    <Code>←</Code> or <Code>→</Code>, <Code>Home</Code> or{" "}
                    <Code>End</Code>
                  </td>
                  <td>Move it a step, or all the way</td>
                </tr>
              </tbody>
            </table>
            <p>
              Everything else works with <Code>Tab</Code>, <Code>Enter</Code>,
              and the arrow keys, as in other web pages.{" "}
              <TopicLink slug="first-request">
                Send your first request
              </TopicLink>{" "}
              walks through the editor.
            </p>
          </>
        ),
      },
    ],
  },
];

export function Faq() {
  return FAQ_GROUPS.map((group) => (
    <section key={group.id} className="flex flex-col gap-4">
      <h2 id={group.id}>{group.title}</h2>
      {group.items.map(({ id, title, Answer }) => (
        <div key={id} className="flex flex-col gap-2">
          <h3 id={id}>{title}</h3>
          <Answer />
        </div>
      ))}
    </section>
  ));
}
