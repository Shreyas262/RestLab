import { Code, Example, TopicLink, type GuideSection } from "./prose";

export const readingResponsesSections: readonly GuideSection[] = [
  { id: "the-status-line", title: "The status line" },
  { id: "body", title: "Body" },
  { id: "search-in-the-body", title: "Search in the body" },
  { id: "download-the-body", title: "Download the body" },
  { id: "overview", title: "Overview" },
  { id: "metadata", title: "Metadata" },
];

export function ReadingResponses() {
  return (
    <>
      <p>
        Every response is shown the same way: a status line that states the
        outcome, then three tabs with the details.
      </p>

      <h2 id="the-status-line">The status line</h2>
      <p>
        The line above the tabs tells you what happened, in words, so you
        don&apos;t have to rely on colour:
      </p>
      <Example label="The four kinds of outcome">
        {`Success: 200 OK · 143 ms · 1.2 KB
HTTP error: 404 Not Found · 98 ms · 2 bytes
Request failed: The request timed out before a response arrived. (TIMEOUT)
Request cancelled.`}
      </Example>
      <p>
        An HTTP error is still a full response with headers and a body, and
        those often explain what went wrong.{" "}
        <TopicLink slug="status-codes">Status codes</TopicLink> lists the common
        ones. A failed request means no response arrived: the server
        couldn&apos;t be reached, the browser blocked the response, it took
        longer than 15 seconds, or it was larger than 5 MB. A PDF or ZIP file
        may take 30 seconds and have 25 MB when it is sent from Browser-direct.
      </p>
      <p>
        While the next request is running, the last response stays in place,
        marked “Previous response”. The new outcome replaces it, also when the
        request fails. If you cancel, the previous response stays.
      </p>
      <p>
        Clear, at the top of the response panel, removes the response after
        asking, and brings back the sample requests. The response isn&apos;t
        kept anywhere, so you have to send the request again to see it.
      </p>

      <h2 id="body">Body</h2>
      <p>
        The Body tab is selected first and stays selected for later responses.
        It shows the body according to its type:
      </p>
      <ul>
        <li>
          <strong>JSON</strong> is indented and highlighted. Values appear
          exactly as received, so large numbers keep all their digits and
          repeated keys stay visible. JSON larger than 256 KB is shown as plain
          text, with a note.
        </li>
        <li>
          <strong>Text</strong>, such as HTML, XML, CSV, or SVG, is shown as
          text. It is never rendered as a page.
        </li>
        <li>
          <strong>Images</strong> such as PNG, JPEG, GIF, and WebP are shown as
          a preview.
        </li>
        <li>
          <strong>Other binary data</strong>, such as a PDF or an archive, is
          not displayed, but you can download it.
        </li>
      </ul>
      <p>
        If the server says a body is JSON but it isn&apos;t valid, you see the
        raw text and a processing error. Nothing that arrived is thrown away.
        The copy button copies the text as shown.
      </p>

      <h2 id="search-in-the-body">Search in the body</h2>
      <p>
        The magnifying glass above the body opens a search field. It finds text
        in what is shown, in upper or lower case, and marks up to 1,000 matches.
        Press <Code>Enter</Code> for the next match, <Code>Shift</Code>+
        <Code>Enter</Code> for the previous one, and <Code>Escape</Code> to
        close it.
      </p>

      <h2 id="download-the-body">Download the body</h2>
      <p>
        Download body saves the body as a file, such as{" "}
        <Code>response.json</Code>. Text is saved as it was received, without
        the indentation you see. Files come from the API you called, so open
        only those you trust.
      </p>

      <h2 id="overview">Overview</h2>
      <p>
        The whole response as JSON: status, headers, body, timing, size, and how
        the request was sent. It&apos;s useful to copy everything at once, for
        example into a bug report. Images and other binary data are replaced by
        a short placeholder.
      </p>

      <h2 id="metadata">Metadata</h2>
      <p>
        Status, duration, size, content type, how the request was sent, and the
        response headers as a table. Size is the size of the body after
        decompression.
      </p>
      <p>
        When the request is sent from your browser, you only see the headers the
        server chooses to share. Others, and <Code>Set-Cookie</Code> always, are
        hidden by the browser.{" "}
        <TopicLink slug="strategies-and-cors">
          Execution strategies and CORS
        </TopicLink>{" "}
        explains why.
      </p>
    </>
  );
}
