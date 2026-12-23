import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const urlsAndQueryStringsSections: readonly GuideSection[] = [
  { id: "parts-of-a-url", title: "The parts of a URL" },
  { id: "query-strings", title: "Query strings" },
  { id: "percent-encoding", title: "Percent-encoding" },
  { id: "fragments", title: "Fragments" },
  { id: "in-restlab", title: "In RestLab" },
];

export function UrlsAndQueryStrings() {
  return (
    <>
      <p>
        A URL is the address of something on the web. For an API, it names the
        thing you want to read or change, and often carries options such as a
        search term.
      </p>

      <h2 id="parts-of-a-url">The parts of a URL</h2>
      <Example label="A URL with every common part">
        https://api.example.com:8443/products/42?currency=eur#reviews
      </Example>
      <ul>
        <li>
          <Code>https</Code> is the scheme: how to connect. <Code>https</Code>{" "}
          is encrypted, and <Code>http</Code> is not.
        </li>
        <li>
          <Code>api.example.com</Code> is the host: which server to ask.
        </li>
        <li>
          <Code>8443</Code> is the port. It&apos;s usually left out, and then
          it&apos;s 443 for <Code>https</Code> and 80 for <Code>http</Code>.
        </li>
        <li>
          <Code>/products/42</Code> is the path: which thing on that server.
        </li>
        <li>
          <Code>currency=eur</Code> is the query, after the <Code>?</Code>.
        </li>
        <li>
          <Code>reviews</Code> is the fragment, after the <Code>#</Code>.
        </li>
      </ul>

      <h2 id="query-strings">Query strings</h2>
      <p>
        Most APIs read the query as a list of parameters, each written as{" "}
        <Code>name=value</Code> and joined with <Code>&amp;</Code>. They often
        filter, sort, or page through results. This form is a convention: the
        standards don&apos;t say what a parameter means or what happens when a
        name appears twice. The API&apos;s documentation does.
      </p>

      <h2 id="percent-encoding">Percent-encoding</h2>
      <p>
        Some characters have a job in a URL, and others aren&apos;t allowed in
        it. To use one as plain text, it&apos;s replaced by <Code>%</Code> and
        two hexadecimal digits for each of its bytes. A space becomes{" "}
        <Code>%20</Code>, and an <Code>&amp;</Code> inside a value becomes{" "}
        <Code>%26</Code>, so it doesn&apos;t start a new parameter.
      </p>
      <Example label="The value: salt & pepper">q=salt%20%26%20pepper</Example>
      <p>
        You may also see a space written as <Code>+</Code>. That comes from HTML
        forms, and many servers accept both in a query.
      </p>

      <h2 id="fragments">Fragments</h2>
      <p>
        A fragment points to a place within what comes back, such as a heading
        on a page. It&apos;s for the client only and is never sent to the
        server, so it can&apos;t change what an API returns.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        Each row on the Params tab becomes one parameter. Rows are added after
        any query that&apos;s already in the URL, and names and values are
        encoded for you, so type them as plain text. A <Code>%20</Code> typed
        into a row is sent as those three characters, not as a space.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        describes the tab.
      </p>
      <p>
        RestLab refuses a URL with a user name or password in it. That form is
        deprecated, because it makes secrets easy to leak. Use the Auth tab
        instead.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("dummyjson")}>
          open a DummyJSON sample in the playground
        </PageLink>
        , change the value of <Code>limit</Code>, and watch the Final URL line.
      </p>
    </>
  );
}
