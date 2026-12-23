import { sampleHref } from "../../public-apis";
import {
  Code,
  Example,
  PageLink,
  TopicLink,
  type GuideSection,
} from "../prose";

export const authenticationSections: readonly GuideSection[] = [
  { id: "who-and-what", title: "Who you are and what you may do" },
  { id: "basic", title: "Basic" },
  { id: "bearer-tokens", title: "Bearer tokens" },
  { id: "api-keys", title: "API keys" },
  { id: "401-and-403", title: "401 and 403" },
  { id: "keeping-secrets-safe", title: "Keeping secrets safe" },
  { id: "in-restlab", title: "In RestLab" },
];

export function Authentication() {
  return (
    <>
      <p>
        Many APIs want to know who is asking before they answer. You prove it
        with a secret that you send along with each request.
      </p>

      <h2 id="who-and-what">Who you are and what you may do</h2>
      <p>
        Authentication is about who you are. Authorization is about what you may
        do. HTTP mixes the words: the header that proves who you are is called{" "}
        <Code>Authorization</Code>. Its value starts with the name of a scheme,
        such as <Code>Basic</Code> or <Code>Bearer</Code>.
      </p>

      <h2 id="basic">Basic</h2>
      <p>
        Basic sends a user name and password, joined by a colon and written in
        Base64.
      </p>
      <Example label="User name “user”, password “pass”">
        Authorization: Basic dXNlcjpwYXNz
      </Example>
      <p>
        Base64 is a way of writing text, not encryption. Anyone who sees this
        value can read the password, so use Basic only with <Code>https</Code>.
      </p>

      <h2 id="bearer-tokens">Bearer tokens</h2>
      <p>
        A bearer token is a string that the API, or a login service it trusts,
        gave you.
      </p>
      <Example label="A bearer token">
        Authorization: Bearer mF_9.B5f-4.1JqM
      </Example>
      <p>
        “Bearer” means that whoever holds the token can use it, with no further
        proof. That makes it as sensitive as a password. Many tokens expire, and
        then you need a new one. The scheme comes from OAuth 2.0, a standard for
        giving apps limited access, but many APIs use it on its own.
      </p>

      <h2 id="api-keys">API keys</h2>
      <p>
        An API key is a fixed string that identifies you or your app. No
        standard says how to send one. Each API picks its own header, such as{" "}
        <Code>X-API-Key</Code>, or a query parameter, and its documentation
        tells you which.
      </p>

      <h2 id="401-and-403">401 and 403</h2>
      <p>
        <Code>401 Unauthorized</Code> means that valid credentials are missing:
        you sent none, or they are wrong or expired. The{" "}
        <Code>WWW-Authenticate</Code> header of the response names the scheme to
        use. <Code>403 Forbidden</Code> means that the server understood you and
        still refuses. Sending the same credentials again won&apos;t help.
      </p>

      <h2 id="keeping-secrets-safe">Keeping secrets safe</h2>
      <ul>
        <li>
          Use <Code>https</Code>, so nobody on the way can read the secret.
        </li>
        <li>
          Keep secrets out of URLs if you can. URLs end up in server logs,
          browser history, and shared links. For OAuth access tokens, current
          security guidance forbids it.
        </li>
        <li>
          Don&apos;t paste them into chats, screenshots, or code that others can
          see.
        </li>
        <li>
          If one gets out, revoke it at the API and create a new one. Deleting
          the message isn&apos;t enough.
        </li>
      </ul>

      <h2 id="in-restlab">In RestLab</h2>
      <p>
        The Auth tab has Bearer token, Basic, and API key, and builds the header
        or parameter for you.{" "}
        <TopicLink slug="parameters-headers-body">
          Parameters, headers, and body
        </TopicLink>{" "}
        describes each one. If you save a request with a secret in it, encrypt
        the template.{" "}
        <TopicLink slug="saved-templates">Saved templates</TopicLink> explains
        what that protects.
      </p>
      <p>
        Try it:{" "}
        <PageLink href={sampleHref("httpbin")}>
          open an httpbin sample in the playground
        </PageLink>
        , choose Bearer token on the Auth tab, enter a made-up token, and press
        Send. httpbin returns the headers it received, with{" "}
        <Code>Authorization</Code> among them. Don&apos;t send a real secret to
        a test service.
      </p>
    </>
  );
}
