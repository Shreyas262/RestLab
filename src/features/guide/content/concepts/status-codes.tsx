import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const statusCodesSections: readonly GuideSection[] = [
  { id: "classes", title: "The five classes" },
  { id: "common-codes", title: "Codes you'll meet often" },
  { id: "unknown-codes", title: "Codes you don't know" },
  { id: "no-status-code", title: "When there is no status code" },
  { id: "in-restlab", title: "In RestLab" },
];

export function StatusCodes() {
  return (
    <>
      <p>
        Every HTTP response has a status code: a three-digit number that says
        how the request went. It&apos;s the first thing to look at when an API
        doesn&apos;t do what you expect.
      </p>

      <h2 id="classes">The five classes</h2>
      <p>The first digit tells you most of the story:</p>
      <ul>
        <li>
          <strong>1xx, informational.</strong> The request arrived, and the
          final answer is still to come.
        </li>
        <li>
          <strong>2xx, successful.</strong> It worked.
        </li>
        <li>
          <strong>3xx, redirection.</strong> Something more is needed to finish,
          usually a request to another address.
        </li>
        <li>
          <strong>4xx, client error.</strong> The server sees a problem with the
          request. Usually something has to change before you try again.
        </li>
        <li>
          <strong>5xx, server error.</strong> The request looked valid, but the
          server couldn&apos;t handle it.
        </li>
      </ul>

      <h2 id="common-codes">Codes you&apos;ll meet often</h2>
      <ul>
        <li>
          <Code>200 OK</Code>: it worked, and the result is usually in the body.
        </li>
        <li>
          <Code>201 Created</Code>: something new was created.
        </li>
        <li>
          <Code>204 No Content</Code>: it worked, and there is no body.
        </li>
        <li>
          <Code>301 Moved Permanently</Code>: the address has changed for good.
        </li>
        <li>
          <Code>304 Not Modified</Code>: the copy you already have is still
          current.
        </li>
        <li>
          <Code>400 Bad Request</Code>: the server couldn&apos;t make sense of
          the request.
        </li>
        <li>
          <Code>401 Unauthorized</Code>: valid credentials are missing.
        </li>
        <li>
          <Code>403 Forbidden</Code>: the server understood the request, but
          won&apos;t do it. Your credentials may not be enough.
        </li>
        <li>
          <Code>404 Not Found</Code>: there is nothing at this address, or the
          server won&apos;t say that there is.
        </li>
        <li>
          <Code>405 Method Not Allowed</Code>: this address doesn&apos;t support
          the method.
        </li>
        <li>
          <Code>422 Unprocessable Content</Code>: the body is well formed, but
          the server can&apos;t act on what it says.
        </li>
        <li>
          <Code>429 Too Many Requests</Code>: slow down. A{" "}
          <Code>Retry-After</Code> header may say how long to wait.
        </li>
        <li>
          <Code>500 Internal Server Error</Code>: something unexpected went
          wrong on the server.
        </li>
        <li>
          <Code>502 Bad Gateway</Code>: a server in between got an invalid
          answer from the one behind it.
        </li>
        <li>
          <Code>503 Service Unavailable</Code>: the server is overloaded or down
          for maintenance. Try again later.
        </li>
      </ul>

      <h2 id="unknown-codes">Codes you don&apos;t know</h2>
      <p>
        The list can grow, and some services use codes of their own. Go by the
        first digit: treat an unknown <Code>471</Code> as a <Code>400</Code>.
        The body often explains the rest. The IANA registry below lists every
        registered code.
      </p>

      <h2 id="no-status-code">When there is no status code</h2>
      <p>
        A status code always comes from a server that answered. If the server
        can&apos;t be reached or takes too long, there is no response, and so no
        code. That&apos;s a different kind of problem from a <Code>500</Code>.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        The status line shows the code with its meaning in words. A 4xx or 5xx
        is labelled “HTTP error”, and its headers and body are there to read. If
        no usable response arrives, the line says “Request failed” with a reason
        instead.{" "}
        <TopicLink slug="reading-responses">Read the response</TopicLink>{" "}
        describes each outcome.
      </p>
      <p>
        Redirects are followed for you, so you normally see the final response
        and not the 3xx before it.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("httpbin")}>
          open an httpbin sample in the playground
        </PageLink>
        , change the method to <Code>GET</Code> and the URL to the one below,
        and press Send. Replace <Code>404</Code> to see other codes.
      </p>
      <Example label="A URL that always answers with 404">
        https://httpbin.org/status/404
      </Example>
    </>
  );
}
