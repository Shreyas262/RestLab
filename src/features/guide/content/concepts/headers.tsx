import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const headersSections: readonly GuideSection[] = [
  { id: "what-a-header-is", title: "What a header is" },
  { id: "request-headers", title: "Request headers" },
  { id: "response-headers", title: "Response headers" },
  { id: "names-and-values", title: "Names and values" },
  { id: "custom-headers", title: "Custom headers and X-" },
  { id: "in-restlab", title: "In RestLab" },
];

export function Headers() {
  return (
    <>
      <p>
        Headers carry information about a request or a response, apart from the
        data itself: its format, who is asking, or how long it may be kept.
      </p>

      <h2 id="what-a-header-is">What a header is</h2>
      <p>
        A header is a name and a value. A message can have many of them, and
        each one has its own meaning. The standards call them fields.
      </p>
      <Example label="Two headers">
        {`Content-Type: application/json
Cache-Control: no-cache`}
      </Example>

      <h2 id="request-headers">Request headers</h2>
      <ul>
        <li>
          <Code>Accept</Code>: the formats you would like back.
        </li>
        <li>
          <Code>Accept-Language</Code>: the languages you prefer.
        </li>
        <li>
          <Code>Authorization</Code>: proof of who you are.
        </li>
        <li>
          <Code>Content-Type</Code>: the format of the body you send.
        </li>
        <li>
          <Code>If-None-Match</Code>: send the data only if it has changed since
          the version you have.
        </li>
      </ul>

      <h2 id="response-headers">Response headers</h2>
      <ul>
        <li>
          <Code>Content-Type</Code>: the format of the body you received.
        </li>
        <li>
          <Code>Cache-Control</Code>: whether and how long the response may be
          reused.
        </li>
        <li>
          <Code>ETag</Code>: a label for this version of the data, to use with{" "}
          <Code>If-None-Match</Code>.
        </li>
        <li>
          <Code>Location</Code>: another address, such as the target of a
          redirect or something that was just created.
        </li>
        <li>
          <Code>Retry-After</Code>: how long to wait before you ask again.
        </li>
      </ul>

      <h2 id="names-and-values">Names and values</h2>
      <p>
        Upper and lower case make no difference in a name:{" "}
        <Code>content-type</Code> and <Code>Content-Type</Code> are the same
        header. In a value they can matter, depending on the header.
      </p>
      <p>
        When a name appears more than once, the values are usually read as one
        list, separated by commas. <Code>Set-Cookie</Code> is the well-known
        exception.
      </p>

      <h2 id="custom-headers">Custom headers and X-</h2>
      <p>
        APIs can define headers of their own. Their names often start with{" "}
        <Code>X-</Code>, once a sign for “not standard”. New names
        shouldn&apos;t use it any more, because many such headers became
        permanent and were then hard to rename. You&apos;ll still see it often,
        and it changes nothing about how a header works.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        Add header on the Headers tab offers common request headers with a short
        description, and Custom header for any other. The headers of a response
        are on the Metadata tab.
      </p>
      <p>
        Browsers don&apos;t let a web page set every header or read every
        response header. RestLab warns you about those it can&apos;t send.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        and{" "}
        <TopicLink slug="strategies-and-cors">
          Execution strategies and CORS
        </TopicLink>{" "}
        have the details.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("icanhazdadjoke")}>
          open an icanhazdadjoke sample in the playground
        </PageLink>{" "}
        and send it. Its <Code>Accept</Code> header asks for JSON. Change the
        value to <Code>text/plain</Code>, send it again, and compare.
      </p>
    </>
  );
}
