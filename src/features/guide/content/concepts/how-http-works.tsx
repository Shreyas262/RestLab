import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const howHttpWorksSections: readonly GuideSection[] = [
  { id: "client-and-server", title: "Client and server" },
  { id: "request", title: "What a request contains" },
  { id: "response", title: "What a response contains" },
  { id: "stateless", title: "Each request stands alone" },
  { id: "versions", title: "HTTP versions" },
  { id: "in-restlab", title: "In RestLab" },
];

export function HowHttpWorks() {
  return (
    <>
      <p>
        HTTP is the set of rules that browsers, apps, and servers use to talk to
        each other on the web. A REST API uses the same rules as a web page. The
        difference is mostly in what comes back: data for a program instead of a
        page for a person.
      </p>

      <h2 id="client-and-server">Client and server</h2>
      <p>
        The program that asks is the client, and the program that answers is the
        server. The client opens a connection and sends a request, and the
        server sends back a response. These are roles, not kinds of machines: a
        server becomes a client when it calls another API.
      </p>

      <h2 id="request">What a request contains</h2>
      <ul>
        <li>
          <strong>A method</strong>, which says what you want to do, such as{" "}
          <Code>GET</Code> to read something.
        </li>
        <li>
          <strong>A target</strong>, which says what you want to do it to. It
          comes from the URL.
        </li>
        <li>
          <strong>Headers</strong>, which are named pieces of extra information,
          such as the format you would like back.
        </li>
        <li>
          <strong>A body</strong>, if you are sending data. Many requests have
          none.
        </li>
      </ul>
      <Example label="A request as HTTP/1.1 writes it">
        {`GET /posts/1 HTTP/1.1
Host: jsonplaceholder.typicode.com
Accept: application/json`}
      </Example>

      <h2 id="response">What a response contains</h2>
      <p>
        A response is built the same way, but starts with a status code: a
        number that says how it went. Headers follow, then an empty line, and
        then the body if there is one.
      </p>
      <Example label="A response, shortened">
        {`HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{ "id": 1, "title": "…" }`}
      </Example>

      <h2 id="stateless">Each request stands alone</h2>
      <p>
        HTTP is stateless: a server can understand each request without knowing
        the ones before it. That&apos;s why an API usually wants your token or
        key with every request, not only with the first. A server may still
        store data between requests, but the request has to say what it refers
        to.
      </p>

      <h2 id="versions">HTTP versions</h2>
      <p>
        HTTP/1.1, HTTP/2, and HTTP/3 are all in use. Methods, status codes, and
        headers mean the same in each of them. What changes is how the messages
        travel. HTTP/1.1 sends them as readable text, while HTTP/2 and HTTP/3
        use a compact binary form that lets many requests share one connection.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        The request panel holds the four parts of a request: the method and URL
        at the top, then headers and body on their tabs. The Params and Auth
        tabs help you fill in the URL and the headers. In the response panel,
        the status line shows the status code, the Body tab the body, and the
        Metadata tab the headers.
      </p>
      <p>
        You don&apos;t choose the HTTP version. With Browser-direct, your
        browser and the server agree on one. Backend proxy uses HTTP/1.1.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("jsonplaceholder")}>
          open a JSONPlaceholder sample in the playground
        </PageLink>
        , press Send, and find each part of the response.{" "}
        <TopicLink slug="first-request">Send your first request</TopicLink> goes
        through it step by step.
      </p>
    </>
  );
}
