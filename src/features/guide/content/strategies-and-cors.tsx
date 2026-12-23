import { isProxyAvailable } from "@/execution/proxy-availability";
import { INSTALL_GUIDE_URL } from "../repository";
import {
  Code,
  Example,
  linkClass,
  PageLink,
  TopicLink,
  type GuideSection,
} from "./prose";

export const strategiesAndCorsSections: readonly GuideSection[] = [
  { id: "browser-direct", title: "Browser-direct" },
  { id: "what-cors-is", title: "What CORS is" },
  { id: "backend-proxy", title: "Backend proxy" },
  { id: "network-error", title: "When a request fails with NETWORK_ERROR" },
  { id: "related", title: "Related" },
];

export function StrategiesAndCors() {
  const proxyAvailable = isProxyAvailable();

  return (
    <>
      <p>
        An execution strategy is the route a request takes to the API. You
        choose it with Send from, at the bottom of the request panel:
        Browser-direct, which is the default, or Backend proxy. RestLab never
        switches strategy on its own, not even after a failure.
      </p>

      <h2 id="browser-direct">Browser-direct</h2>
      <p>
        Your browser makes the request itself, from your network. That means it
        can reach APIs that only you can reach, such as a server running on{" "}
        <Code>localhost</Code> or on your company network.
      </p>
      <p>
        It also means the browser&apos;s security rules apply. Two of them
        matter here:
      </p>
      <ul>
        <li>
          Some headers can&apos;t be set by a web page, and the browser drops
          them silently. RestLab warns you about them on the Headers tab.
        </li>
        <li>
          The browser only lets RestLab read a response if the API allows it.
          This is CORS.
        </li>
      </ul>

      <h2 id="what-cors-is">What CORS is</h2>
      <p>
        CORS, short for cross-origin resource sharing, is how an API tells
        browsers which websites may read its responses. The API answers with
        headers like this:
      </p>
      <Example label="A response header that allows every website">
        Access-Control-Allow-Origin: *
      </Example>
      <p>
        If the header is missing, or names a different website, the browser
        receives the response but keeps it from RestLab. Before many requests,
        such as those with a JSON body, the browser also asks the API for
        permission first.
      </p>
      <p>
        Even when a response is allowed, the browser shows only a few headers,
        plus those the API lists in <Code>Access-Control-Expose-Headers</Code>.
        That&apos;s why Metadata may show fewer headers than the API sent.
      </p>
      <p>
        <TopicLink slug="cors">CORS and the same-origin policy</TopicLink>{" "}
        explains why browsers do this, and what it doesn&apos;t protect.
      </p>

      <h2 id="backend-proxy">Backend proxy</h2>
      <p>
        Your browser hands the request to the RestLab server, which calls the
        API and passes the response back. CORS doesn&apos;t apply, so this works
        with public APIs that don&apos;t allow browser requests, and Metadata
        shows every response header, including <Code>Set-Cookie</Code>.
      </p>
      {!proxyAvailable && (
        <p>
          This site runs without the proxy, so the option is switched off here.
          To use it, run RestLab on your own computer. The{" "}
          <a
            href={INSTALL_GUIDE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            install guide (opens in a new tab)
          </a>{" "}
          shows how.
        </p>
      )}
      <p>It has limits of its own:</p>
      <ul>
        <li>
          It only reaches public addresses on ports 80 and 443. A request to{" "}
          <Code>localhost</Code>, a private network, or another port fails with{" "}
          <Code>DESTINATION_BLOCKED</Code>. Use Browser-direct for those.
        </li>
        <li>
          A few headers that belong to the connection, such as <Code>Host</Code>{" "}
          and <Code>Accept-Encoding</Code>, aren&apos;t forwarded. RestLab warns
          you about them on the Headers and Auth tabs.
        </li>
        <li>
          All visitors share a limit on how many requests it sends. Past the
          limit, a request fails with <Code>RATE_LIMITED</Code>. Wait a minute
          and try again, or use Browser-direct.
        </li>
        <li>
          The whole request passes through the RestLab server, including any
          token or password. The server doesn&apos;t store requests, and its log
          records only the API&apos;s host name and the outcome. Use
          Browser-direct if you don&apos;t want a token to pass through it.
        </li>
      </ul>

      <h2 id="network-error">When a request fails with NETWORK_ERROR</h2>
      <p>
        With Backend proxy, it means the RestLab server didn&apos;t answer.
        Check your connection and try again.
      </p>
      <p>
        With Browser-direct, there are more possible causes. The browser reports
        a CORS block in the same way as a server that can&apos;t be reached, on
        purpose, so RestLab can&apos;t tell them apart. When you see this
        failure, check in this order:
      </p>
      <ol>
        <li>
          Is the URL right, including <Code>http</Code> or <Code>https</Code>{" "}
          and the port?
        </li>
        <li>
          Is the server running? Try opening the URL in a new browser tab.
        </li>
        <li>
          Does the API allow browser requests? Its documentation usually says.
          The browser&apos;s developer tools console names CORS errors
          explicitly.
        </li>
      </ol>
      <p>
        If CORS is the cause and the API is public, send the request from
        Backend proxy
        {!proxyAvailable && " in a RestLab you run yourself"}. If you control
        the API, you can allow RestLab&apos;s address in its CORS settings
        instead. Every entry in the{" "}
        <PageLink href="/apis">Public APIs</PageLink> directory allowed browser
        requests when it was last checked.
      </p>

      <h2 id="related">Related</h2>
      <p>
        <TopicLink slug="reading-responses">Read the response</TopicLink>{" "}
        describes the failure messages and the Metadata tab.
      </p>
    </>
  );
}
