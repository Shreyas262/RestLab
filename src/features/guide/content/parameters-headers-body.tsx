import { Code, Example, TopicLink, type GuideSection } from "./prose";

export const parametersHeadersBodySections: readonly GuideSection[] = [
  { id: "query-parameters", title: "Query parameters" },
  { id: "authentication", title: "Authentication" },
  { id: "headers", title: "Headers" },
  { id: "body", title: "Body" },
  { id: "curl-commands", title: "cURL commands" },
  { id: "next", title: "Next" },
];

export function ParametersHeadersBody() {
  return (
    <>
      <p>
        Below the URL, four tabs hold the rest of the request: Params, Auth,
        Headers, and Body. When the address that will be requested differs from
        the one you typed, a Final URL line appears under it.
      </p>

      <h2 id="query-parameters">Query parameters</h2>
      <p>
        Each row on the Params tab is one parameter, with a name and a value.
        Use Add parameter for a new row and the checkbox to switch a row off
        without deleting it. Switched-off rows and rows without a name are
        skipped. The number on the tab counts the rows that will be sent.
      </p>
      <p>
        You don&apos;t need to encode anything. Values are encoded for you, and
        parameters already in the URL are kept, with yours added after them.{" "}
        <TopicLink slug="urls-and-query-strings">
          URLs and query strings
        </TopicLink>{" "}
        explains the encoding.
      </p>
      <Example label="URL https://dummyjson.com/products/search, parameter q = phone case">
        Final URL: https://dummyjson.com/products/search?q=phone%20case
      </Example>

      <h2 id="authentication">Authentication</h2>
      <p>
        If an API needs a token, a password, or a key, choose the type on the
        Auth tab. The API&apos;s documentation says which one it uses.{" "}
        <TopicLink slug="authentication">Authentication</TopicLink> explains the
        types.
      </p>
      <ul>
        <li>
          Bearer token is sent as{" "}
          <Code>Authorization: Bearer &lt;token&gt;</Code>. Enter only the
          token.
        </li>
        <li>
          Basic sends a user name and password, encoded but not encrypted, in
          the <Code>Authorization</Code> header. Use it with <Code>https</Code>{" "}
          URLs.
        </li>
        <li>
          API key is sent in a header or a query parameter, under the name the
          API asks for. Choose the header if the API accepts both, because
          servers often write URLs to their logs.
        </li>
      </ul>
      <p>
        If you also set the same header or parameter yourself, yours is sent
        instead, and the Auth tab says so. Switching to another type clears what
        you entered.
      </p>
      <p>
        When an API redirects to another site, the <Code>Authorization</Code>{" "}
        header isn&apos;t sent there. Backend proxy also holds back an API key
        header from the Auth tab. With Browser-direct, the browser sends it
        along, and RestLab can&apos;t prevent that.{" "}
        <TopicLink slug="redirects-and-caching">
          Redirects and caching
        </TopicLink>{" "}
        explains what a redirect is.
      </p>

      <h2 id="headers">Headers</h2>
      <p>
        The Headers tab works like the Params tab, but Add header opens a menu.
        Custom header adds an empty row. Below it are common headers, each with
        a short description. Choosing one fills in its name, and a usual value
        where there is one, such as <Code>Accept: application/json</Code> to ask
        for JSON. Type to replace the value. For an <Code>Authorization</Code>{" "}
        header, use the Auth tab, which the last item of the menu opens.{" "}
        <TopicLink slug="headers">Headers</TopicLink> explains the common ones.
      </p>
      <p>
        Browsers don&apos;t let web pages set some headers, such as{" "}
        <Code>Cookie</Code>, <Code>Host</Code>, <Code>Origin</Code>,{" "}
        <Code>Referer</Code>, and any name that starts with <Code>Sec-</Code> or{" "}
        <Code>Proxy-</Code>. RestLab warns you next to such a row, because the
        browser drops it without telling anyone. Backend proxy can send some of
        them, such as <Code>Cookie</Code>, but not all, and the warnings change
        with the strategy you choose.{" "}
        <TopicLink slug="strategies-and-cors">
          Execution strategies and CORS
        </TopicLink>{" "}
        explains why.
      </p>

      <h2 id="body">Body</h2>
      <p>
        Choose a body type on the Body tab: none, JSON, or text. JSON must be
        valid before the request can be sent, and the error points to the
        problem.{" "}
        <TopicLink slug="json-and-media-types">JSON and media types</TopicLink>{" "}
        lists common mistakes.
      </p>
      <Example label="A JSON body for POST https://httpbin.org/anything">
        {`{
  "title": "Hello",
  "done": false
}`}
      </Example>
      <p>
        Format JSON indents the body and changes nothing else, so large numbers
        keep all their digits.
      </p>
      <p>
        RestLab adds a <Code>Content-Type</Code> header for you:{" "}
        <Code>application/json</Code> for JSON and <Code>text/plain</Code> for
        text. If you add your own <Code>Content-Type</Code> header, yours is
        sent instead.
      </p>
      <p>
        <Code>GET</Code> requests never have a body. When you switch to{" "}
        <Code>GET</Code>, the body editor is disabled but keeps what you typed,
        so switching back to <Code>POST</Code> brings it back. Every other
        method can send a body, and for <Code>DELETE</Code> it&apos;s optional.
      </p>

      <h2 id="curl-commands">cURL commands</h2>
      <p>
        API documentation often shows requests as <Code>curl</Code> commands,
        and the network tab of your browser&apos;s developer tools can copy a
        request as one. Paste such a command into the URL field, or choose
        Import cURL in the cURL menu at the top of the request panel. It fills
        the editor and sends nothing. <TopicLink slug="curl">cURL</TopicLink>{" "}
        explains how to read one.
      </p>
      <Example label="A command to try">
        {`curl https://httpbin.org/anything \\
  -H 'Content-Type: application/json' \\
  -d '{"title": "Hello"}'`}
      </Example>
      <p>
        Commands for bash and for the Windows Command Prompt both work. If
        RestLab has no setting for an option, it tells you what was left out. A
        command that uploads a file or a form can&apos;t be imported.
      </p>
      <p>
        Copy as cURL, in the same menu, copies your request as a command for
        bash, as used on macOS and Linux and in Git Bash on Windows. The command
        contains everything you entered, including keys and tokens, so be
        careful where you paste it. Windows versions of <Code>curl</Code> can
        change accented letters and emoji in a body.
      </p>

      <h2 id="next">Next</h2>
      <p>
        Send the request, then see{" "}
        <TopicLink slug="reading-responses">Read the response</TopicLink>.
      </p>
    </>
  );
}
