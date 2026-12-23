import { sampleHref } from "../public-apis";
import { Code, Example, PageLink, TopicLink, type GuideSection } from "./prose";

export const firstRequestSections: readonly GuideSection[] = [
  { id: "choose-a-method", title: "1. Choose a method and enter a URL" },
  { id: "press-send", title: "2. Press Send" },
  { id: "read-the-response", title: "3. Read the response" },
  { id: "start-over", title: "4. Start over" },
  { id: "next-steps", title: "Next steps" },
];

export function FirstRequest() {
  return (
    <>
      <p>
        RestLab sends one HTTP request at a time and shows you everything that
        comes back. You don&apos;t need an account, and nothing leaves your
        browser until you press Send.
      </p>

      <h2 id="choose-a-method">1. Choose a method and enter a URL</h2>
      <p>
        Pick a method from the list next to the URL field: <Code>GET</Code>,{" "}
        <Code>POST</Code>, <Code>PUT</Code>, <Code>PATCH</Code>, or{" "}
        <Code>DELETE</Code>. <Code>GET</Code> reads data, and it&apos;s the
        right choice for most first requests.
      </p>
      <p>
        Then type the full address, including <Code>https://</Code>. Only{" "}
        <Code>http</Code> and <Code>https</Code> URLs are accepted, and a URL
        can&apos;t contain a username or password. Enter those on the Auth tab
        instead.
      </p>
      <Example label="A request to try">
        GET https://jsonplaceholder.typicode.com/posts/1
      </Example>
      <p>
        Or skip the typing:{" "}
        <PageLink href={sampleHref("jsonplaceholder")}>
          open a JSONPlaceholder sample in the playground
        </PageLink>
        .
      </p>

      <h2 id="press-send">2. Press Send</h2>
      <p>
        You can also press <Code>Ctrl</Code>+<Code>Enter</Code> anywhere in the
        editor, or <Code>⌘</Code>+<Code>Enter</Code> on a Mac. While the request
        is running, Send turns into Cancel. A request that takes longer than 15
        seconds is stopped and reported as a timeout.
      </p>
      <p>
        If something in the request is wrong, such as a missing URL or invalid
        JSON in the body, nothing is sent. The message appears next to the
        field, and the editor opens the tab that contains it.
      </p>

      <h2 id="read-the-response">3. Read the response</h2>
      <p>
        The response appears next to the editor on a wide screen, where you can
        drag the line between them, and below it on a narrower one. A line at
        the top states the outcome in words:
      </p>
      <Example label="A successful response">
        Success: 200 OK · 143 ms · 292 bytes
      </Example>
      <p>
        A <Code>404</Code> or <Code>500</Code> is still a response. It&apos;s
        labelled as an HTTP error, and its headers and body are there to read.
        Only when no response arrives at all, for example because the server
        can&apos;t be reached, does RestLab report the request as failed.{" "}
        <TopicLink slug="reading-responses">Read the response</TopicLink>{" "}
        explains each tab.
      </p>

      <h2 id="start-over">4. Start over</h2>
      <p>
        The New button at the top of the request panel clears the editor. Next
        to the panel&apos;s title you see what you&apos;re working on. If it has
        changes you haven&apos;t saved, RestLab asks before anything replaces
        them. If you reload or close the playground, the browser asks first too.
      </p>

      <h2 id="next-steps">Next steps</h2>
      <ul>
        <li>
          Learn what happens when you press Send:{" "}
          <TopicLink slug="how-http-works">How HTTP works</TopicLink>,{" "}
          <TopicLink slug="http-methods">HTTP methods</TopicLink>, and{" "}
          <TopicLink slug="rest">REST</TopicLink>.
        </li>
        <li>
          Add query parameters, headers, or a body:{" "}
          <TopicLink slug="parameters-headers-body">
            Parameters, headers, and body
          </TopicLink>
          .
        </li>
        <li>
          Pick an API to explore from the{" "}
          <PageLink href="/apis">Public APIs</PageLink> directory.
        </li>
        <li>
          Keep a request for later:{" "}
          <TopicLink slug="saved-templates">Saved templates</TopicLink>.
        </li>
      </ul>
    </>
  );
}
