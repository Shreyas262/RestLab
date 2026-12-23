import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const redirectsAndCachingSections: readonly GuideSection[] = [
  { id: "redirects", title: "What a redirect is" },
  { id: "redirect-methods", title: "Which redirects keep the method" },
  { id: "caches", title: "What a cache does" },
  { id: "cache-control", title: "Cache-Control" },
  { id: "has-it-changed", title: "Asking whether something has changed" },
  { id: "in-restlab", title: "In RestLab" },
];

export function RedirectsAndCaching() {
  return (
    <>
      <p>
        The answer you get isn&apos;t always from the address you asked, or as
        new as you think. Redirects send you elsewhere, and caches keep copies
        of earlier answers.
      </p>

      <h2 id="redirects">What a redirect is</h2>
      <p>
        A redirect is a response that says “look over there”. It has a 3xx
        status code and a <Code>Location</Code> header with the other address.
        Most clients then send a new request to it.
      </p>
      <Example label="A redirect">
        {`HTTP/1.1 301 Moved Permanently
Location: https://example.com/new-address`}
      </Example>

      <h2 id="redirect-methods">Which redirects keep the method</h2>
      <ul>
        <li>
          <Code>301</Code> (permanent) and <Code>302</Code> (temporary): a{" "}
          <Code>POST</Code> usually turns into a <Code>GET</Code>, and its body
          is lost. That&apos;s for historical reasons.
        </li>
        <li>
          <Code>303</Code>: read the result at the other address with{" "}
          <Code>GET</Code>.
        </li>
        <li>
          <Code>307</Code> (temporary) and <Code>308</Code> (permanent): the
          method and body stay the same.
        </li>
      </ul>
      <p>
        If an API seems to ignore the data you <Code>POST</Code>, check the URL.
        An <Code>http</Code> address or a missing slash at the end may have
        caused a redirect that dropped the body.
      </p>

      <h2 id="caches">What a cache does</h2>
      <p>
        A cache keeps a response and uses it again for later requests. That
        saves time and traffic. Your browser has one, and there may be shared
        ones between you and the server. A response is fresh for a while, and
        then stale. A fresh one can be used without asking the server.
      </p>

      <h2 id="cache-control">Cache-Control</h2>
      <p>
        A server uses the <Code>Cache-Control</Code> header to say how its
        response may be kept:
      </p>
      <ul>
        <li>
          <Code>max-age=60</Code>: it stays fresh for 60 seconds.
        </li>
        <li>
          <Code>no-cache</Code>: keep it, but check with the server before each
          use. The name is misleading.
        </li>
        <li>
          <Code>no-store</Code>: don&apos;t keep it at all.
        </li>
        <li>
          <Code>private</Code>: it&apos;s for one user, so shared caches
          mustn&apos;t keep it.
        </li>
      </ul>

      <h2 id="has-it-changed">Asking whether something has changed</h2>
      <p>
        A response may have an <Code>ETag</Code>, a label for that version of
        the data. Send the label back in <Code>If-None-Match</Code>, and the
        server compares. If nothing has changed, it answers{" "}
        <Code>304 Not Modified</Code> without a body, and you use the copy you
        have. <Code>Last-Modified</Code> and <Code>If-Modified-Since</Code> do
        the same with a date.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        Redirects are followed for you, and you see only the final response. A
        token from the Auth tab isn&apos;t sent on to another site, so a
        redirect can end in a <Code>401</Code>.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        has the details.
      </p>
      <p>
        Your browser&apos;s cache is never used: each Send asks again. A shared
        cache on the API&apos;s side may still answer, and an <Code>Age</Code>{" "}
        header is a sign of that.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("github")}>
          open a GitHub sample in the playground
        </PageLink>{" "}
        and send it. Copy the whole value of <Code>etag</Code> from the Metadata
        tab, including <Code>W/</Code> and the quotes. Choose{" "}
        <Code>If-None-Match</Code> from Add header, paste the value, and send
        again. You should get a <Code>304</Code>.
      </p>
    </>
  );
}
