import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const corsSections: readonly GuideSection[] = [
  { id: "origins", title: "What an origin is" },
  { id: "same-origin-policy", title: "The same-origin policy" },
  { id: "allowing-a-site", title: "How an API allows a site" },
  { id: "preflight", title: "Preflight requests" },
  { id: "what-cors-does-not-do", title: "What CORS doesn't do" },
  { id: "in-restlab", title: "In RestLab" },
];

export function Cors() {
  return (
    <>
      <p>
        A request can work in a terminal and fail in a web page, with the same
        URL and the same headers. The reason is usually CORS, a set of rules
        that browsers apply to web pages.
      </p>

      <h2 id="origins">What an origin is</h2>
      <p>
        An origin is the scheme, host, and port of a URL together. Two URLs have
        the same origin only if all three match. The path doesn&apos;t count.
      </p>
      <Example label="Three different origins">
        {`https://example.com
http://example.com
https://api.example.com`}
      </Example>

      <h2 id="same-origin-policy">The same-origin policy</h2>
      <p>
        While you&apos;re signed in to your bank in one tab, a page in another
        tab must not be able to read your account. That&apos;s why browsers keep
        origins apart: by default, a script on one origin can&apos;t read
        responses from another.
      </p>

      <h2 id="allowing-a-site">How an API allows a site</h2>
      <p>
        CORS, short for cross-origin resource sharing, lets a server make
        exceptions. The browser adds an <Code>Origin</Code> header that says
        which site is asking, and the server answers with who may read the
        response:
      </p>
      <Example label="One site may read the response">
        Access-Control-Allow-Origin: https://example.com
      </Example>
      <p>
        A <Code>*</Code> allows every site. If the header is missing or names
        another site, the browser withholds the response from the page.
      </p>
      <p>
        A page also sees only a few of the headers, such as{" "}
        <Code>Content-Type</Code>. The server can add more with{" "}
        <Code>Access-Control-Expose-Headers</Code>.
      </p>

      <h2 id="preflight">Preflight requests</h2>
      <p>
        Before some requests, the browser asks for permission with a separate{" "}
        <Code>OPTIONS</Code> request, called a preflight. If the server
        doesn&apos;t agree, the real request is never sent. The usual reasons
        for a preflight are:
      </p>
      <ul>
        <li>
          the method is <Code>PUT</Code>, <Code>PATCH</Code>, or{" "}
          <Code>DELETE</Code>
        </li>
        <li>the body is JSON</li>
        <li>
          there is an <Code>Authorization</Code> header or a custom one
        </li>
      </ul>
      <p>The Fetch Standard, listed below, has the exact rules.</p>

      <h2 id="what-cors-does-not-do">What CORS doesn&apos;t do</h2>
      <p>
        CORS doesn&apos;t protect an API from being called. Only browsers apply
        it. A terminal, a server, or an app can call the same API freely, so an
        API still needs authentication.
      </p>
      <p>
        A blocked response doesn&apos;t always mean that nothing happened,
        either. Without a preflight, the request reaches the server, and the
        server may act on it. Only the answer is kept from the page.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        CORS applies when you send with Browser-direct, because RestLab is a web
        page like any other. The browser doesn&apos;t tell RestLab that CORS was
        the reason, so a blocked response looks the same as a server that
        can&apos;t be reached. Backend proxy sends from a server, where CORS
        doesn&apos;t apply.{" "}
        <TopicLink slug="strategies-and-cors">
          Execution strategies and CORS
        </TopicLink>{" "}
        compares the two and says what to do about a blocked request.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("jsonplaceholder")}>
          open a JSONPlaceholder sample in the playground
        </PageLink>{" "}
        and send it with your browser&apos;s developer tools open. The network
        tab shows <Code>Access-Control-Allow-Origin</Code> among the response
        headers.
      </p>
    </>
  );
}
