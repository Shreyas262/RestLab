import { sampleHref } from "../../public-apis";
import { Code, PageLink, TopicLink, type GuideSection } from "../prose";

export const restSections: readonly GuideSection[] = [
  { id: "what-rest-is", title: "What REST is" },
  { id: "resources", title: "Resources and representations" },
  { id: "uniform-interface", title: "A uniform interface" },
  { id: "stateless", title: "Stateless" },
  { id: "in-practice", title: "REST in practice" },
  { id: "in-restlab", title: "In RestLab" },
];

export function Rest() {
  return (
    <>
      <p>
        REST is a way to design systems that talk over a network. The idea
        behind it: if every service works by the same few rules, a client needs
        to learn much less about each one.
      </p>

      <h2 id="what-rest-is">What REST is</h2>
      <p>
        REST stands for Representational State Transfer. Roy Fielding, one of
        the authors of HTTP, described it in a dissertation in 2000, as the
        design behind the web. It&apos;s a set of constraints, not a standard or
        a file format, so there&apos;s no official test for whether an API is
        REST.
      </p>

      <h2 id="resources">Resources and representations</h2>
      <p>
        A resource is anything you can name: a product, a user, today&apos;s
        weather in a city. Each one is identified by a URL.
      </p>
      <p>
        You never get the resource itself, only a representation of it: its
        state at that moment, written in some format. The same product could
        come as JSON for a program or as a web page for a person.
      </p>

      <h2 id="uniform-interface">A uniform interface</h2>
      <p>
        In REST, all resources are used in the same way. With HTTP, that means
        the URL says which resource, and the method says what to do with it:
      </p>
      <ul>
        <li>
          <Code>GET /products</Code> lists products.
        </li>
        <li>
          <Code>POST /products</Code> adds one.
        </li>
        <li>
          <Code>GET /products/42</Code> reads one.
        </li>
        <li>
          <Code>PATCH /products/42</Code> changes part of it.
        </li>
        <li>
          <Code>DELETE /products/42</Code> removes it.
        </li>
      </ul>
      <p>
        These paths are a common style, not a rule. REST doesn&apos;t say what a
        URL should look like.
      </p>

      <h2 id="stateless">Stateless</h2>
      <p>
        Each request contains everything the server needs to understand it. The
        server doesn&apos;t have to remember where you left off, so any of its
        machines can answer, and a failed request is easier to recover from.
      </p>

      <h2 id="in-practice">REST in practice</h2>
      <p>
        Fielding&apos;s REST also expects responses to contain links to what you
        can do next, as web pages do. A client then follows links instead of
        building URLs from documentation. Many APIs that are called REST leave
        this out. In everyday use, “REST API” mostly means JSON over HTTP, with
        URLs for things and methods for actions.
      </p>
      <p>
        So don&apos;t expect two REST APIs to work the same way. Paths, names,
        paging, and errors differ, and each API&apos;s documentation is the
        place to look.
      </p>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        The request panel follows the same pattern: the URL names the resource,
        the method says what to do, and the body holds the representation you
        send.{" "}
        <TopicLink slug="urls-and-query-strings">
          URLs and query strings
        </TopicLink>{" "}
        and <TopicLink slug="http-methods">HTTP methods</TopicLink> cover each
        part.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("jsonplaceholder")}>
          open a JSONPlaceholder sample in the playground
        </PageLink>
        . It lists the posts of one user. Then switch off the parameter, add{" "}
        <Code>/1</Code> to the end of the URL, and send it again to read a
        single post.
      </p>
    </>
  );
}
