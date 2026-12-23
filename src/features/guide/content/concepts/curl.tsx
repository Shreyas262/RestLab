import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const curlSections: readonly GuideSection[] = [
  { id: "what-curl-is", title: "What curl is" },
  { id: "reading-a-command", title: "Reading a command" },
  { id: "common-options", title: "Options you'll meet often" },
  { id: "quotes-and-line-breaks", title: "Quotes and line breaks" },
  { id: "secrets", title: "Secrets in commands" },
  { id: "in-restlab", title: "In RestLab" },
];

export function Curl() {
  return (
    <>
      <p>
        API documentation often shows a request as a line that starts with{" "}
        <Code>curl</Code>. Once you can read those lines, you can use nearly any
        API&apos;s examples.
      </p>

      <h2 id="what-curl-is">What curl is</h2>
      <p>
        curl, also written cURL, is a free program that sends requests from a
        terminal. macOS, Windows, and most Linux systems include it. A command
        is plain text, so it&apos;s an easy way to share a request.
      </p>

      <h2 id="reading-a-command">Reading a command</h2>
      <Example label="A request that creates something">
        {`curl https://httpbin.org/anything \\
  -X POST \\
  -H 'Content-Type: application/json' \\
  -d '{"title": "Hello"}'`}
      </Example>
      <p>
        The URL says where, <Code>-X</Code> is the method, each <Code>-H</Code>{" "}
        is a header, and <Code>-d</Code> is the body. With no options at all,
        curl sends a <Code>GET</Code>.
      </p>

      <h2 id="common-options">Options you&apos;ll meet often</h2>
      <ul>
        <li>
          <Code>-X</Code> or <Code>--request</Code>: the method.
        </li>
        <li>
          <Code>-H</Code> or <Code>--header</Code>: one header. It can be
          repeated.
        </li>
        <li>
          <Code>-d</Code> or <Code>--data</Code>: a body. It makes the request a{" "}
          <Code>POST</Code>, so <Code>-X POST</Code> isn&apos;t needed. Unless
          you set a <Code>Content-Type</Code>, curl says it&apos;s form data,
          even if it&apos;s JSON.
        </li>
        <li>
          <Code>-u</Code> or <Code>--user</Code>: a user name and password, sent
          as Basic authentication unless you choose another kind.
        </li>
        <li>
          <Code>-L</Code> or <Code>--location</Code>: follow redirects. curl
          doesn&apos;t do that on its own.
        </li>
        <li>
          <Code>-i</Code> or <Code>--show-headers</Code>: show the response
          headers too.
        </li>
        <li>
          <Code>-v</Code> or <Code>--verbose</Code>: show everything that was
          sent and received.
        </li>
      </ul>

      <h2 id="quotes-and-line-breaks">Quotes and line breaks</h2>
      <p>
        Quotes keep a value with spaces or symbols together. They belong to the
        terminal, not to curl, so the rules depend on where you type. Most
        examples are written for bash: single quotes, and a <Code>\</Code> at
        the end of a line that continues. The Windows Command Prompt needs
        double quotes and a <Code>^</Code> instead. If an example fails there,
        check the quotes first.
      </p>

      <h2 id="secrets">Secrets in commands</h2>
      <p>
        A command contains everything, including tokens and passwords. Terminals
        keep a history of what you typed, and a command copied from your
        browser&apos;s developer tools can contain your login cookies. Remove
        secrets before you share one.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        Paste a command into the URL field to turn it into a request, or use
        Copy as cURL for the other direction.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        describes both.
      </p>
      <p>
        A copied command may work in a terminal when Browser-direct fails. curl
        isn&apos;t a browser, so <TopicLink slug="cors">CORS</TopicLink>{" "}
        doesn&apos;t apply to it. It can also send headers that a browser
        won&apos;t.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("httpbin")}>
          open an httpbin sample in the playground
        </PageLink>
        , choose Copy as cURL, and paste the command into a text editor. The
        body follows <Code>--data-raw</Code>, a close relative of{" "}
        <Code>-d</Code>. No method is named, because a body already makes it a{" "}
        <Code>POST</Code>.
      </p>
    </>
  );
}
