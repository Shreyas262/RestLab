# Testing Strategy

**Status:** Accepted · **Last reviewed:** 2026-12-07
**Depends on:** `TECH_STACK.md` §7, `ARCHITECTURE.md` §12, `REQUIREMENTS.md`, `API_INTEGRATION.md`

## 1. Purpose

This document defines what RestLab tests, with which tools, at which layer, and what is required before a milestone counts as done. The aim is confidence in behavior that matters (error classification, normalization, proxy security) rather than a coverage number.

## 2. Principles

1. Test behavior, not implementation details.
2. Put logic where it is cheap to test. The layered structure keeps domain code free of React so it needs no rendering.
3. Tests never call live external APIs. Network behavior is mocked or faked.
4. Security-sensitive code gets tests before it is exposed.
5. Every functional requirement maps to at least one test.
6. A bug fix starts with a failing test.

## 3. Tooling

| Purpose                 | Tool                                     | Status                   |
| ----------------------- | ---------------------------------------- | ------------------------ |
| Test runner, unit tests | Vitest                                   | Present (`test`)         |
| Component tests         | React Testing Library in jsdom (ADR-019) | Present                  |
| End-to-end              | Playwright                               | Planned (M15)            |
| Static checks           | TypeScript strict mode, ESLint           | Present (`strict: true`) |
| Formatting check        | Prettier                                 | Present (`format:check`) |
| IndexedDB in tests      | `fake-indexeddb` (ADR-026)               | Present                  |
| Accessibility checks    | `axe-core` (ADR-038)                     | Present                  |
| Continuous integration  | GitHub Actions (ADR-022)                 | Present                  |

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `format:check`, `test` (single run), `test:watch`.

Vitest environments: Node for domain, execution, and server tests; jsdom only for component tests. Component tests run code compiled by React Compiler, as in the build (ADR-032). Vitest does not support async Server Components, so those are left to end-to-end tests.

## 4. Test Layers

### 4.1 Domain (`src/domain`)

Pure unit tests, no mocks needed.

- Request schemas: valid and invalid URLs, schemes, credentials in URLs, header names, JSON bodies, body types per method (GET never sends a body; DELETE body optional), duplicate parameters.
- URL building: parameter merging, encoding, disabled and empty-key rows skipped, preserved existing query strings.
- Authentication: what each type sends, with the examples of RFC 7617; a header or parameter set by hand wins; every refused setting, with a message that does not repeat it; which `Authorization` values can be read back.
- cURL commands: words as bash and cmd split them; every group of options; notes and refusals, which never repeat a value; commands as Chrome, Firefox, and Postman write them; quoting of special and control characters; a copied command imports as the same request.
- Response normalization and classification: JSON, text, image, empty, binary, missing content type, charset decoding.
- Parsing: valid JSON, malformed JSON (raw body and metadata kept), empty body.
- Error categories and failure codes: each maps to the correct category.
- JSON highlighter tokenizer: correct tokens for every JSON value type; output contains text only; formatting keeps large numbers and duplicate keys as received, and gives up on extreme nesting.
- Display limit and base64 helpers. Long text is split without losing or parting a character.
- Search: every match in order, case ignored, special characters taken literally, the limit of 1,000.
- Body file: the name for each type, text as received, exact bytes, and no name from the server.
- Templates: stored-template schemas accept plain and encrypted records, read records without authentication as having none, accept unfinished requests, and reject malformed records; name rules and sorting; a blank URL or one of only spaces is refused, and any other URL accepted (ADR-050).
- Public API directory: every "Try it" sample passes the request schema; search matches name, description, category, and base URL, ignores case and accents, and requires every word; category and key filters combine with the search, and every chip count equals what the list shows with that filter on (ADR-053).

### 4.2 Execution (`src/execution`)

Unit tests with a fake `fetch`.

- Browser executor: a 200 response, 404 and 500 returned as responses (not failures), network rejection as `NETWORK_ERROR`, `TIMEOUT`, `CANCELLED`, `RESPONSE_TOO_LARGE`, `cache: "no-store"` set. The higher limits for PDF and ZIP files, and only for those.
- Body is read exactly once.
- Size equals decoded bytes read.
- Proxy executor: maps the success envelope (including upstream 404) to a response and derives the parsed body; maps each failure code and uses the client's own message; maps a non-JSON or malformed reply from the endpoint to `INTERNAL_ERROR`, or to `RATE_LIMITED` when its status is 429; its own timeout, cancellation, and an unreachable proxy; sends nothing where the proxy is off.
- Both executors return the same result shape for equivalent inputs.
- `executeRequest`: each strategy calls only its own executor, and a failure never tries the other one.

### 4.3 Server and proxy (`src/server`, Route Handler)

The highest-priority tests in the project. Written before the endpoint is reachable beyond local development.

- Destination policy matrix. Each row must be tested for both allow and block:
  - loopback, private, link-local (including `169.254.169.254`), unspecified, CGNAT, multicast, IPv6 equivalents, IPv4-mapped IPv6
  - alternative IPv4 notations (decimal, octal, hex, shortened)
  - credentials in URL, disallowed scheme, disallowed port
- Hostnames resolving to a blocked address, and to a mix of allowed and blocked addresses.
- DNS rebinding: a name that resolves to an allowed address at check time and a blocked one at connect time is refused.
- Redirects: to a blocked destination, to an allowed one, exceeding the hop limit. An API key header does not go to another origin.
- Credentials: the proxy and the browser executor send the same for every type, and the log has none of them.
- Timeout and oversized response handling.
- Incoming checks: wrong content type, cross-site `Sec-Fetch-Site` or `Origin`, a call the proxy made itself, oversized request.
- Header policy: nothing forwarded from the incoming request; hop-by-hop headers stripped; no header values in logs.
- Handler contract: invalid body returns `INVALID_REQUEST`; upstream errors return success envelopes; each failure code has its HTTP status; deeply nested JSON keeps its raw body; only `POST` exported.
- Proxy switch (ADR-039): a build on Vercel has it off whatever else is set, and any other build on; where it is off, every call is refused unread.
- Rate limit: calls in a minute and calls at once, a new minute, places freed after success and failure, and refused calls not counted.
- Error messages leak no internal details.
- Security headers: `src/app/security-headers.test.ts` checks the rule in `next.config.ts` (ADR-035).

DNS resolution and the upstream transport are injected, and replaced by controllable fakes in tests (`ARCHITECTURE.md` §6.5). The transport's own tests use a real HTTP server on `127.0.0.1` (`src/test/upstream-server.ts`) with fake DNS and an address policy that allows loopback. They cover what a fake would hide: the connection going to the checked address, decompression, size limits, and aborts. They have no certificate, so the HTTPS success path is checked by hand.

### 4.4 Components and features (`src/features`)

React Testing Library. Query by role and label, as users do, which doubles as an accessibility check.

- Request editor: add, edit, remove, enable, and disable parameter and header rows; the Add header menu adds a custom row and a common header with its value selected or its example, opens the Auth tab, and closes on Escape, and its list holds no header that the browser refuses or the proxy drops (ADR-049); final URL shown only when it differs from the typed one; body disabled for GET with content kept; validation messages appear; Send becomes Cancel while executing.
- Auth tab: each type is sent; switching the type leaves nothing behind; secrets are masked in the fields, the final URL, and the history; warnings; focus and messages after a refused Send; templates with and without encryption restore it.
- Execution states: initial, executing, success, HTTP error, execution failure, cancelled, processing error each render distinctly and not by color alone.
- Editing after a template or sample is loaded, or after Save: the edited request is sent. Edits, loads, and locks while a save is still running are kept.
- Refused actions: focus goes to the field, its message is tied to it, and it is announced, for Send, the save and unlock dialogs, and renaming.
- Focus after a dialog closes or a button disappears: back to the control that opened the dialog, to the template after Lock, and to the Templates tab after a delete.
- Split layout: the divider follows the pointer from where it was grabbed, moves with the keyboard, keeps its limits, and resets on a double-click. Real dragging, the stacked layout, and overflow need a browser.
- No permanent loading state after failure, timeout, or cancel.
- A result from an aborted request does not overwrite newer state. A request that another page interrupts is cancelled, and the next one can be sent.
- History: what an entry says for each outcome, order and limit, loading with both answers to the question and the strategy restored, removing and clearing with focus, and what locking or deleting an encrypted template removes.
- Response inspector: three tabs, keyboard operable; Body tab for JSON, JSON above the display limit, text, image, invalid image data, empty, binary, and unparseable; copy action gives feedback.
- Search in the body: opening and closing with focus, marks across JSON tokens, the pause in typing, moving around the ends, counts, scrolling only when asked, another tab and a new response, and the frame in browsers without the Highlight API. jsdom has neither that API nor layout, so the tests supply them.
- Download: the name and content for text, images, and binary bodies.
- Strategy selector: default is browser-direct; the chosen strategy is sent; it never changes on its own after any failure or Cancel; it is saved with a template. Hints after a browser-direct or proxy `NETWORK_ERROR` and a proxy `DESTINATION_BLOCKED`, and none after other failures. Header warnings follow the selected strategy. Where the proxy is off, it cannot be chosen, and a template saved with it keeps it.
- Template storage (Node, `fake-indexeddb`): create, read, update, delete; records survive reopening; name collisions, the 50-template limit, and missing records are refused; damaged records are skipped and counted; no IndexedDB reports unavailable storage.
- Template encryption (Node Web Crypto): round trip; the URL, headers, and body are absent from the stored record; a new salt per key and IV per encryption; wrong passphrase, altered ciphertext, and a ciphertext moved to another id are refused.
- Unsaved edits: what the title strip says and its notice; the question before a template, a locked template, a sample, and a new request; both answers and Escape; no question without changes; focus afterwards; the browser's warning only while there are unsaved changes.
- cURL: import through the dialog and the URL field, the question with both answers, the strategy kept, nothing sent, notes, refused commands, copying, a refused copy, and a blocked clipboard.
- Last response: kept and marked while sending and after Cancel, replaced by a response or a failure.
- Clearing the response: `clear` returns a completed state to idle and does nothing while executing or idle; Clear appears only with a response or a failure and is disabled while executing; it asks, keeps the response on "Keep it" and Escape with focus back on Clear, and on "Clear" returns to the empty state with the announcement and focus on the first sample; a failure and the response kept after Cancel clear too; the find box closes; the editor and history stay as they are (ADR-051).
- Editing helpers: the keyboard shortcut from the body, the URL, and a button, and not from a dialog; counts on the tabs; Format JSON keeps values and explains invalid JSON.
- Templates UI: save with and without encryption, the plain-text warning, load fills the editor and every field stays editable, unlock and wrong passphrase, lock, Modified marker, rename, delete with confirmation, storage errors shown. Save, Save as new, and an update are refused without a URL, with the message, focus, and announcement, and the dialog stays closed; the message goes away once a URL is typed; an unfinished request with a URL still saves; `useTemplates` refuses plain and encrypted requests without a URL; an old template without a URL still loads, renames, and deletes (ADR-050).
- Guide and directory pages: render their groups, topics, and entries; "On this page" lists every section of a topic in order, and each link has its heading; previous and next stay within a group; the topic list for narrow screens starts folded up and holds the same topics as the one for wide screens; a source shows its publisher and date and opens in a new tab; the directory search and filters combine, the status line gives the count and names the filters, and says when nothing matches; Clear filters resets everything and moves focus to the search; a change further down returns to the start of the results; an entry shows its check date only when it differs; the server-rendered directory holds every entry (ADR-053); every link in a guide topic points to an existing page or directory sample; an unknown topic is not found; "Try it" fills the editor without sending; the empty response area links to both pages.
- Guide sources: every concept starts with a primary source, and every source has a publisher, an HTTPS link, and a real date. Every concept page ends with "In RestLab" and "Sources", and has a "Try it" link to an existing sample (ADR-052).
- Footer and information pages: the footer has its links and is in the root layout; each page lists all of its headings in order; every internal link points to an existing page, with and without the proxy; the install commands match `README.md`; the FAQ gives the limits the executors apply; the FAQ and privacy pages say whether the build has the proxy (ADR-054).
- Theme: the head script for each combination of system setting and cookie; the menu applies and stores a choice, follows the system setting, and never applies the other theme while hydrating. jsdom has no `matchMedia`, so `src/test/setup.ts` installs the one in `src/test/system-theme.ts`.

- Accessibility: `axe-core` finds no problems on the playground in its main states, the Add header menu, a save refused without a URL, the question before the response is cleared, the template dialogs, the guide, the directory with and without filters, the information pages, and the not-found page (`accessibility.test.tsx` in `features/playground` and `app`, ADR-038). The rules about color are off, because jsdom has no layout. With a menu open, the one note that the menu stands outside the landmarks is accepted, because Radix puts it at the end of the body.

### 4.5 End-to-end (planned)

Playwright, added in M15. Network is stubbed at the browser or server boundary, not live.

Candidate flows: configure and send with each method; HTTP error handling; strategy selection; saving a template and loading it after a reload; "Try it" from the directory; theme persistence across reloads; responsive layouts at desktop, tablet, and mobile widths; keyboard-only operation.

## 5. Requirements Traceability

| Requirement                 | Primary test layers                   |
| --------------------------- | ------------------------------------- |
| FR-01 Request configuration | Domain, components                    |
| FR-02 Method support        | Domain, execution                     |
| FR-03 Saved templates       | Domain, features, components          |
| FR-04 Execution             | Execution, components                 |
| FR-05 Response inspection   | Domain, components                    |
| FR-06 Error handling        | Domain, execution, server, components |
| FR-07 Application state     | Components                            |
| FR-08 Theme                 | Components, manual                    |
| FR-09 Guide and directory   | Domain, components, manual            |
| FR-10 cURL                  | Domain, components, manual            |
| FR-11 History               | Features, components                  |
| FR-12 Authentication        | Domain, server, components            |
| FR-13 Information pages     | Components, manual                    |
| NFR-04 Reliability          | Execution, components                 |
| NFR-05 Security             | Server, components (safe rendering)   |
| NFR-06 Accessibility        | Components, end-to-end, manual        |

Keep this table current when requirements change. Test names reference the requirements they cover (§6).

## 6. Conventions

- Tests sit next to the code they cover and are named `*.test.ts` or `*.test.tsx`.
- The extension selects the environment (Vitest projects in `vitest.config.mts`): `*.test.ts` runs in Node, `*.test.tsx` runs in jsdom with `src/test/setup.ts`. Hook and component tests use `.tsx`.
- Test files import `describe`, `test`, and `expect` from `vitest`; globals are off.
- Every top-level `describe`, and every `test` outside a `describe`, ends with the requirement IDs it covers in parentheses, for example `describe("buildFinalUrl (FR-01)", …)`. The IDs then appear in every full test name and in Vitest output.
- `src/app/` and test files are not compiled by React Compiler in tests, because tests call async pages outside a render. `src/test/compiler-probe.test.tsx` fails if the compiler stops running.
- Shared fixtures (sample responses, request configs) live in `src/test/`. Fixtures represent realistic API output, including large, malformed, and empty payloads.
- No snapshot tests for large rendered output. Assert on specific content.
- No arbitrary time delays. Use fake timers for timeout and duration tests.
- Mock only at boundaries (`fetch`, DNS, upstream transport, IndexedDB, the Next.js router). Do not mock domain functions to test other domain functions.
- jsdom has no App Router, so `src/test/setup.ts` mocks `next/navigation` for every jsdom test. Tests set the pathname and search parameters, and read `replace` calls, through `navigation` in `src/test/next-navigation.ts`; it is reset after each test. The mocked `notFound()` throws `NOT_FOUND_ERROR`, so a page test can expect the rejection.
- Vitest cannot resolve `server-only`, which Next.js handles itself (ADR-013). `vitest.config.mts` maps it to the empty `src/test/server-only.ts`, so server modules can be tested.
- Async Server Component pages are tested by awaiting the page function and rendering the element it returns.

## 7. Manual Checks

Not all qualities are automated. These checks were done for the MVP on 2026-12-03 (`PROGRESS.md` §5). Repeat the ones a change affects, and all of them before a release:

- Keyboard-only pass through the full workflow.
- Screen reader spot check of loading and error announcements.
- Contrast check in both light and dark themes.
- No flash of the wrong theme on reload.
- Resize and device check at desktop, tablet, and mobile widths.
- Behavior against the real directory APIs, once each, to confirm every "Try it" sample still works. This is a manual check, not part of the automated suite.
- Every source link in the guide's concept pages still opens the cited document, and its date is updated (ADR-052, from M17).
- The privacy page still matches what RestLab stores, and the install page matches `README.md` (ADR-054).
- Templates in a real browser: plain and encrypted templates survive a reload, encrypted ones ask for the passphrase again, and private browsing shows the unavailable message if storage is blocked.
- Large bodies, after a change to how a body is shown: a 250 KB JSON body after a small one, 5 MB of text, and several megabytes on one line, each with a search for a common letter.
- Downloads: a saved file is identical to what the server sent, also a PDF of 25 MB.
- cURL, after a change to its domain code: run copied commands in a real bash against a local server, and compare what arrives with the request. Do the same with sample commands and their import.
- Leaving the playground for another page while a request runs, and with a history, and coming back.
- The proxy endpoint on a production build: an HTTPS request succeeds, `GET` is refused, and a client that disconnects ends the upstream call (logged as `CANCELLED`).

## 8. Definition of Done for a Milestone or Feature

1. Tests for the new behavior written and passing.
2. Existing tests pass.
3. `lint`, `typecheck`, `format:check`, and `build` pass, locally and in CI (`.github/workflows/ci.yml`).
4. Requirements traceability updated if scope changed.
5. Affected documentation updated, including `PROGRESS.md` and `CHANGELOG.md`.
6. Changes left uncommitted for the project owner to review and commit.

## 9. Open Items

None. Accessibility checks and coverage were decided in ADR-038, and continuous integration in ADR-022.
