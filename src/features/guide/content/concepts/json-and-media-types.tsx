import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const jsonAndMediaTypesSections: readonly GuideSection[] = [
  { id: "what-json-looks-like", title: "What JSON looks like" },
  { id: "common-mistakes", title: "Common mistakes" },
  { id: "numbers-and-names", title: "Large numbers and repeated names" },
  { id: "media-types", title: "Media types" },
  { id: "content-type-and-accept", title: "Content-Type and Accept" },
  { id: "in-restlab", title: "In RestLab" },
];

export function JsonAndMediaTypes() {
  return (
    <>
      <p>
        Most REST APIs send and receive JSON, a text format for structured data.
        A media type is the label that tells the other side which format a body
        has.
      </p>

      <h2 id="what-json-looks-like">What JSON looks like</h2>
      <Example label="A JSON object">
        {`{
  "name": "Desk lamp",
  "price": 24.5,
  "inStock": true,
  "tags": ["home", "light"],
  "discount": null
}`}
      </Example>
      <p>
        There are six kinds of value: objects in <Code>{"{ }"}</Code>, arrays in{" "}
        <Code>[ ]</Code>, strings, numbers, <Code>true</Code> or{" "}
        <Code>false</Code>, and <Code>null</Code>. Objects and arrays can hold
        any of them, also each other. A single string or number is valid JSON
        too.
      </p>

      <h2 id="common-mistakes">Common mistakes</h2>
      <p>JSON looks like JavaScript but is stricter. These are all invalid:</p>
      <ul>
        <li>a comma after the last item</li>
        <li>single quotes, or names without quotes</li>
        <li>comments</li>
        <li>
          numbers with a leading zero, such as <Code>007</Code>
        </li>
        <li>
          <Code>True</Code> or <Code>NULL</Code> with capital letters
        </li>
      </ul>

      <h2 id="numbers-and-names">Large numbers and repeated names</h2>
      <p>
        JSON sets no limit on the size of a number, but many programs do. In
        JavaScript, for example, <Code>9007199254740993</Code> turns into{" "}
        <Code>9007199254740992</Code>. That&apos;s why some APIs send large ids
        as strings.
      </p>
      <p>
        Names within an object should be unique. If one appears twice, programs
        disagree about what it means. Many keep only the last value.
      </p>

      <h2 id="media-types">Media types</h2>
      <p>
        A media type, also called a MIME type, has a type and a subtype:{" "}
        <Code>application/json</Code>, <Code>text/html</Code>,{" "}
        <Code>image/png</Code>. Parameters may follow, as in{" "}
        <Code>text/html; charset=utf-8</Code>. An ending such as{" "}
        <Code>+json</Code> means that a more specific format is written as JSON,
        for example <Code>application/problem+json</Code> for error details.
      </p>

      <h2 id="content-type-and-accept">Content-Type and Accept</h2>
      <p>
        <Code>Content-Type</Code> describes the body it travels with, in a
        request or a response. <Code>Accept</Code> says what you would like to
        get back. It&apos;s a preference: a server may ignore it and send
        another format, so check the <Code>Content-Type</Code> of the response.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        A JSON body is checked before it&apos;s sent, and an error points to the
        problem. It&apos;s sent as <Code>application/json</Code>, and a text
        body as <Code>text/plain</Code>, unless you set a{" "}
        <Code>Content-Type</Code> yourself.
      </p>
      <p>
        For a response, RestLab uses the <Code>Content-Type</Code> to decide how
        to show the body. JSON is indented, but its values stay exactly as
        received: large numbers keep all their digits, and repeated names stay
        visible.{" "}
        <TopicLink slug="reading-responses">Read the response</TopicLink>{" "}
        describes the Body tab.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("httpbin")}>
          open an httpbin sample in the playground
        </PageLink>
        , add a comma after the last value on the Body tab, and press Send to
        see the error. Then remove it and send again. httpbin returns what it
        received.
      </p>
    </>
  );
}
