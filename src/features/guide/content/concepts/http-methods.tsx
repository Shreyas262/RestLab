import { sampleHref } from "../../public-apis";
import { Code, PageLink, TopicLink, type GuideSection } from "../prose";

export const httpMethodsSections: readonly GuideSection[] = [
  { id: "what-a-method-says", title: "What a method says" },
  { id: "common-methods", title: "The five common methods" },
  { id: "safe-methods", title: "Safe methods" },
  { id: "idempotent-methods", title: "Idempotent methods" },
  { id: "other-methods", title: "Other methods" },
  { id: "in-restlab", title: "In RestLab" },
];

export function HttpMethods() {
  return (
    <>
      <p>
        Every HTTP request starts with a method: one word that says what you
        want to do with the thing the URL names.
      </p>

      <h2 id="what-a-method-says">What a method says</h2>
      <p>
        The same URL can support several methods. <Code>GET /posts/1</Code>{" "}
        reads a post, and <Code>DELETE /posts/1</Code> removes it. The method
        states your intent, but the server decides what really happens. If it
        doesn&apos;t support the method for that URL, it should answer with{" "}
        <Code>405</Code>.
      </p>

      <h2 id="common-methods">The five common methods</h2>
      <ul>
        <li>
          <Code>GET</Code> reads something.
        </li>
        <li>
          <Code>POST</Code> hands over data for the server to process. APIs
          often use it to create something whose address the server chooses.
        </li>
        <li>
          <Code>PUT</Code> replaces what is at the URL with what you send, or
          creates it there. Send the whole thing, not only the part that
          changes.
        </li>
        <li>
          <Code>PATCH</Code> changes part of something. The body describes the
          changes, in a format the API chooses.
        </li>
        <li>
          <Code>DELETE</Code> removes something.
        </li>
      </ul>

      <h2 id="safe-methods">Safe methods</h2>
      <p>
        A method is safe if it only asks to read. <Code>GET</Code> is safe; the
        other four are not. This is a promise about meaning, not a guarantee: a
        badly designed API can still change data on a <Code>GET</Code>.
      </p>

      <h2 id="idempotent-methods">Idempotent methods</h2>
      <p>
        A method is idempotent if sending the same request several times is
        meant to have the same effect as sending it once. <Code>GET</Code>,{" "}
        <Code>PUT</Code>, and <Code>DELETE</Code> are idempotent.{" "}
        <Code>POST</Code> and <Code>PATCH</Code> are not.
      </p>
      <p>
        This matters when a request fails without an answer, because you
        can&apos;t know whether the server acted on it. Repeating a{" "}
        <Code>PUT</Code> is fine. Repeating a <Code>POST</Code> could place an
        order twice. The answers may differ, though: a second{" "}
        <Code>DELETE</Code> may well return <Code>404</Code>, but the thing is
        gone either way.
      </p>

      <h2 id="other-methods">Other methods</h2>
      <p>
        <Code>HEAD</Code> is a <Code>GET</Code> that returns only the headers.{" "}
        <Code>OPTIONS</Code> asks what a server allows; browsers use it to check
        permission before some requests to other sites. <Code>QUERY</Code>, a
        recent addition, is a safe method. The full list is in the IANA registry
        below.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        The list next to the URL has the five common methods. <Code>HEAD</Code>,{" "}
        <Code>OPTIONS</Code>, and <Code>QUERY</Code> aren&apos;t offered. A{" "}
        <Code>GET</Code> is always sent without a body, even if there&apos;s
        text on the Body tab. For <Code>DELETE</Code> a body is optional, and
        some servers reject it.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        has the details.
      </p>
      <p>
        RestLab never repeats a request on its own. After a timeout, you decide
        whether it&apos;s safe to press Send again.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("httpbin")}>
          open an httpbin sample in the playground
        </PageLink>
        , send it with different methods, and look for <Code>method</Code> in
        the answer.
      </p>
    </>
  );
}
