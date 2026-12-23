import { isProxyAvailable } from "@/execution/proxy-availability";
import { INFO_PAGES } from "../../info-pages";
import { PageLink, TopicLink, type GuideSection } from "../prose";

export const privacySections: readonly GuideSection[] = [
  { id: "in-short", title: "In short" },
  { id: "kept-in-this-browser", title: "What is kept in this browser" },
  { id: "what-reaches-a-server", title: "What reaches a server" },
  { id: "delete-your-data", title: "Delete your data" },
];

export function Privacy() {
  return (
    <>
      <h2 id="in-short">In short</h2>
      <p>
        RestLab has no accounts, no analytics, and no tracking. What you save
        stays in your browser. Your requests go to the APIs you call, and pass
        through a RestLab server only if you choose Backend proxy.
      </p>

      <h2 id="kept-in-this-browser">What is kept in this browser</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">Where</th>
            <th scope="col">How long</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Saved templates</th>
            <td>The browser&apos;s IndexedDB storage</td>
            <td>Until you delete them or clear the site data</td>
          </tr>
          <tr>
            <th scope="row">Theme, if you chose light or dark</th>
            <td>A cookie</td>
            <td>Up to one year</td>
          </tr>
          <tr>
            <th scope="row">Editor, last response, and history</th>
            <td>Memory only</td>
            <td>Until you reload or close the page</td>
          </tr>
        </tbody>
      </table>
      <p>
        A template is stored as plain text or encrypted with a passphrase, as
        you choose when you save it. The name of an encrypted template and the
        times it was created and updated are not encrypted.{" "}
        <TopicLink slug="saved-templates">Saved templates</TopicLink> explains
        what encryption protects.
      </p>

      <h2 id="what-reaches-a-server">What reaches a server</h2>
      <ul>
        <li>
          <strong>The APIs you call</strong> receive what you send, including
          keys and tokens. With Browser-direct they also see your IP address, as
          any website you visit does. What they do with it is up to them.
        </li>
        <li>
          <strong>The backend proxy</strong> receives the whole request, passes
          it to the API, and passes the response back. It stores neither. Its
          log holds the API&apos;s host name and the outcome, but no headers and
          no bodies.{" "}
          {isProxyAvailable()
            ? "It is used only when you choose Backend proxy."
            : "This site runs without the proxy, so nothing you send passes through it."}
        </li>
        <li>
          <strong>The host of this site</strong> receives the visits to its
          pages, as every web host does. That includes your IP address and the
          theme cookie, but not your requests, responses, or templates. If you{" "}
          <PageLink href={INFO_PAGES.install.href}>
            run RestLab yourself
          </PageLink>
          , the host is your own computer.
        </li>
      </ul>

      <h2 id="delete-your-data">Delete your data</h2>
      <ul>
        <li>
          Templates: press Delete on a template, or clear the site data for
          RestLab in your browser&apos;s settings to remove all of them. Neither
          can be undone.
        </li>
        <li>
          History: press Clear on the History tab, or reload the page. A reload
          also empties the editor and the response.
        </li>
        <li>
          Theme: choose System in the theme menu, which deletes the cookie.
        </li>
      </ul>
    </>
  );
}
