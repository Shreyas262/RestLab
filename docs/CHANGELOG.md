# Changelog

All notable changes to RestLab are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/).

Each task that changes behavior, structure, dependencies, or documentation adds its entries under "Unreleased".

## [Unreleased]

### Added

- Install guide in `README.md` for running RestLab, with the proxy, on your own computer.
- Failure code `PROXY_UNAVAILABLE` (403), for builds without the proxy.
- ADR-039: no proxy on Vercel.
- Panels for templates, request, and response, with icons on actions, tabs, and empty states.
- Four sample requests in the empty response panel. They fill the editor and send nothing.
- A link to the GitHub repository in the header.
- shadcn/ui components `badge`, `card`, `dropdown-menu`, and `spinner`, and the Geist Mono font. No new package.
- ADR-040: black and white look with panels, and a theme menu.
- New request button that clears the editor.
- A question before a template, a sample, or a new request replaces unsaved changes.
- The title strip of the request panel says what the editor holds and whether it is saved, with a short notice after each load.
- Ctrl+Enter (or ⌘+Enter) sends from anywhere in the editor.
- The Params and Headers tabs show how many rows will be sent.
- Format JSON for a JSON body. It keeps every value as typed.
- ADR-041: ask before replacing edits, and keep the last response.
- The browser asks before a reload, a closed tab, or another site discards unsaved edits.
- ADR-042: the browser asks before unsaved edits are left behind.
- ADR-043: panels fill the window, with a compact request panel.
- cURL import: a `curl` command for bash or the Windows Command Prompt fills the editor, through a dialog or by pasting it into the URL field. Notes say what was left out, and a command that would become a different request is refused.
- Copy as cURL: copies the request as a command for bash.
- FR-10 and ADR-044, and a section on cURL commands in the guide.
- Search in the response body: a find box with a count, previous and next, and marks on up to 1,000 matches.
- Download of the response body, also of binary content such as PDF and ZIP files, which was thrown away before.
- A hint with the limits when a response is too large.
- ADR-045 and ADR-046.
- Request history: the last 50 sent requests with their outcome, to load into the editor again. It is kept in memory only, and locking an encrypted template removes what was sent from it.
- FR-11 and ADR-047; OD-13 resolved.
- Authentication: an Auth tab for a bearer token, a user name and password, or an API key in a header or query parameter. Secrets are masked, and templates saved before still load.
- FR-12 and ADR-048, and a section on authentication in the guide.
- Clear in the response panel: after a question, it removes the response or failure and brings back the empty panel with the sample requests. The editor and the history stay as they are (ADR-051).
- "On this page" at the top of each guide topic links to its sections (ADR-052).
- Concepts in the guide, with cited sources: How HTTP works, URLs and query strings, HTTP methods, Status codes, Headers, JSON and media types, REST, Authentication, CORS and the same-origin policy, Redirects and caching, and cURL (ADR-052).

- Filters in the public API directory: a chip for each category and "No key needed", with counts, which combine with the search. The bar stays in view on wider screens, and "Clear filters" resets it (ADR-053).
- A footer on every page, with links to the guide, the directory, GitHub, and three new pages: FAQ with the keyboard shortcuts (`/faq`), Privacy (`/privacy`), and Run RestLab yourself (`/run-it-yourself`) (FR-13, ADR-054).

### Changed

- The guide links to the install page in RestLab instead of the README on GitHub.
- Long lines in the examples of the guide wrap instead of scrolling sideways, which the keyboard could not do.
- Directory entries are shorter: the sample as a method badge and path, and "Key optional" only where it applies. The introduction says once that every entry works browser-direct and when they were checked. The category chips replace the links that jumped down the page (ADR-053).
- The guide is arranged in groups, on `/guide` and in the topic list. The topics keep their addresses (ADR-052).
- On narrow screens, the guide's topic list is folded up above the article. On wide ones it scrolls by itself when it doesn't fit (ADR-052).
- A template needs a URL. Save, Save as new, and the update of a loaded template are refused while the URL is blank, with the reason under the URL field. Anything else may still be unfinished, and templates saved earlier without a URL still load (ADR-050).
- Add header on the Headers tab opens a menu: Custom header adds an empty row as before, and six common headers come with their name and a usual value or an example. The last item opens the Auth tab (ADR-049).
- Request and response start at the same size and fill the window from 1280 px. Long content scrolls inside its panel (ADR-043).
- The request panel is more compact: Send next to the URL, Save and New request as buttons in the title strip, Save as new in a menu, the strategy selector in a footer, and the final URL only when it differs from the typed one.
- The copy button sits beside the response tabs, and the body fills the panel.
- The Overview tab no longer repeats the status line above it.
- The Params, Headers, and Body tabs stand on the left of their content. In narrow panes, as on phones, they stay on top.
- The last response stays in place, in greyscale and marked "Previous response", while the next request runs and after it is cancelled. A spinner next to the panel title shows that a request is running.
- New black and white look on every page, with a header that stays in view on wider screens and marks the current page.
- The response status is a badge with an icon and a color for success, redirects, 4xx, and 5xx.
- The theme select is now a button with a menu. The choices and the cookie are the same.
- Animations are switched off for people who prefer reduced motion.
- Builds made on Vercel have no proxy, and no setting turns it on. `/api/execute` refuses every call, Backend proxy is a disabled option, and the description, failure hints, and guide say that it only works when you run RestLab yourself. Other builds are unchanged.
- `API_INTEGRATION.md` §6.7 covers hosts other than Vercel, and the roadmap puts features and UI improvements before the public deployment.
- A PDF or ZIP file sent browser-direct may have 25 MB and take 30 seconds. The limits for everything else, and for the proxy, are unchanged.
- `imageBase64` in the response model and the proxy envelope is now `bodyBase64`, and is also there for binary and undecodable bodies.
- The icons on the response tabs need a wider panel than before, to make room for the new buttons.
- The saved-templates panel is now the Templates tab of a panel that also has the History tab.
- What the editor holds moves to its own row of the title strip below a panel width of 28rem instead of 24rem, to make room for the cURL button.
- `PROJECT_PLAN.md` covers the work after the MVP: the finished redesign as M9, and cURL import and export, response search and download, request history, an authentication helper, environment variables, and end-to-end tests with the public deployment as M10 to M15. The phases in `ROADMAP.md` follow the same order, and outdated statements in the other documents are corrected.
- A `curl` import puts bearer and basic credentials on the Auth tab instead of in a header row.
- The proxy does not send an API key header from the Auth tab to another origin after a redirect.
- On phones, the request tabs take a second row if they need it.
- Environment variables (M14) are no longer planned, and OD-14 (where they are kept) is closed.
- `PROJECT_PLAN.md` adds M16 to M19 before M15: common headers, no template without a URL, and Clear for the response; a guide with concept pages and cited sources; directory filters; and a footer with privacy, FAQ, and install pages. ADR-049 to ADR-054 are accepted for them, and the requirements, interface guidelines, design, architecture, testing strategy, and roadmap mark what is planned.

### Fixed

- A request that was running when the user opened another RestLab page is cancelled. Before, the playground showed Cancel until a reload, and Cancel did nothing.
- A JSON response of about 250 KB no longer freezes the page for many seconds when it replaces a smaller one.
- Scrolling a large response on a single line is quick.

## [0.1.0] - 2026-12-03

The MVP. Not deployed.

### Added

- Project documentation in `docs/`: `PROJECT_OVERVIEW.md`, `REQUIREMENTS.md`, `SYSTEM_DESIGN.md`, `TECH_STACK.md`, `UI_UX_GUIDELINES.md`.
- `ARCHITECTURE.md`: layers, dependency rules, folder structure, execution flows.
- `DECISIONS.md`: ADR-001 to ADR-012.
- `API_INTEGRATION.md`: request construction, response handling, proxy contract and SSRF controls.
- `TESTING_STRATEGY.md`, `ROADMAP.md`, `PROJECT_PLAN.md`, `PROGRESS.md`.
- Root `AGENTS.md` with repository-specific agent instructions.
- ADR-013 to ADR-021: server-only enforcement, response size definition, in-house JSON highlighting, Cache Components flags, DELETE body, theme toggle with cookie, Vitest with jsdom, default execution strategy, ESLint import rules.
- Requirements for execution strategy selection, cancellation, timeout, row enable toggles, and light and dark themes (FR-08).
- Shared failure codes for both executors and proposed proxy origin and content-type checks (`API_INTEGRATION.md`).
- Single open-decisions register (`DECISIONS.md` §5).
- `postcss.config.mjs` and dev dependencies `@tailwindcss/postcss` 4.3.3 and `postcss` 8.5.33 (ADR-003).
- Prettier 3.10.1 with `.prettierrc.json` (defaults) and `.prettierignore`; `eslint-config-prettier` 10.1.8 turns off conflicting ESLint style rules.
- Scripts `typecheck`, `format`, and `format:check`.
- Vitest 5.1.1 with `@vitejs/plugin-react` 6.3.0, jsdom 31.0.1, `@testing-library/react` 16.3.3, and `@testing-library/dom` 10.4.2. `vitest.config.mts` defines a `unit` project (Node, `*.test.ts`) and a `dom` project (jsdom, `*.test.tsx`), with `src/test/setup.ts` for Testing Library cleanup (ADR-019).
- Scripts `test` (single run) and `test:watch`.
- First test: `src/app/page.test.tsx` renders the home page heading.
- `react-hook-form` 7.92.0, `zod` 4.6.7, and `@hookform/resolvers` 7.0.9.
- shadcn/ui initialized (Radix base, `radix-nova` style): `components.json`, `src/lib/utils.ts`, theme variables in `globals.css`, Geist font in the root layout. Added `radix-ui`, `cn`, `class-variance-authority`, `lucide-react`, `tw-animate-css`, and `shadcn`.
- Layer folders `src/domain`, `src/execution`, `src/server`, `src/features`.
- ESLint `no-restricted-imports` rules enforcing the layer import direction (ADR-021).
- `README.md` with purpose, requirements, setup, and scripts.
- GitHub Actions CI (`.github/workflows/ci.yml`) running format check, lint, type check, tests, and build on pushes and pull requests to `main` (ADR-022).
- ADR-022; OD-10 resolved.
- `src/domain/errors`: the shared failure codes with user-safe messages, processing error codes (`JSON_PARSE_ERROR`, `DECODE_ERROR`), and the validation issue type.
- `src/domain/request`: Zod request schema as the single request model (ADR-006), `validateRequest`, `buildFinalUrl`, `prepareRequest` (derived `Content-Type`, no GET body), and forbidden-header detection from the MDN list.
- Request fixtures in `src/test/fixtures/requests.ts` and unit tests for errors and request handling.
- `src/domain/response`: the `NormalizedResponse` model (ADR-007), content-type parsing and classification (JSON, text, binary, empty), charset decoding that replaces invalid bytes with U+FFFD and reports `DECODE_ERROR` only for an unknown charset, JSON parsing that keeps the raw body on failure, and `normalizeResponse`. It builds a normalized response from received status, headers, and body bytes, with size taken from the bytes read (ADR-014). Unit tests cover each part.
- `src/execution/contract`: the `ExecutionResult` union with `responseResult` and `failureResult` constructors, the `Executor` type, and the `ProxyEnvelope` types with the failure-code-to-proxy-status map. Unit tests cover the constructors and the map.
- `src/execution/browser-executor.ts`: the browser-direct executor. It sends the prepared request with `cache: "no-store"`, combines cancellation with a 15 s timeout, reads the body once while counting bytes against a 5 MB limit, and normalizes the result. Rejections map to `NETWORK_ERROR`, `TIMEOUT`, or `CANCELLED`; HTTP 4xx and 5xx are returned as responses. `src/execution/limits.ts` holds the two limits. Unit tests use a mocked `fetch`.
- OD-3 first half decided: 15 s timeout and 5 MB response size limit.
- `src/features/playground/hooks/use-execution.ts`: the execution state hook (ADR-010) with idle, executing, and completed states. It creates an `AbortController` per execution, ignores Send while executing, settles Cancel immediately as `CANCELLED`, aborts on unmount, and drops results from cancelled or unmounted executions. The executor is injectable and defaults to the browser executor. Hook tests use a controllable fake executor.
- shadcn/ui components `button`, `input`, `label`, `tabs`, `textarea`, `checkbox`, and `native-select` in `src/components/ui/`, formatted with Prettier. A native `<select>` is used for the method and body type instead of Radix Select.
- Dev dependency `@testing-library/user-event` 14.6.13 for keyboard and pointer interaction tests, with a smoke test in `src/components/ui/primitives.test.tsx`.
- `src/features/playground/playground.tsx`: the client boundary for the editor. It runs React Hook Form with `zodResolver(requestSchema)`, calls `useExecution` once, and passes state down as props. Default values are in `default-request.ts` (strategy fixed to browser-direct, ADR-020).
- Request bar with a labelled method select, URL input with its error shown next to the field (`aria-invalid`, `aria-describedby`), and one Send/Cancel button that keeps focus when its label changes. Enter in the URL field sends. Validation runs on the first Send, then on change.
- Final URL preview built with `buildFinalUrl`.
- Temporary result output: a status region with text for idle, executing, response (HTTP error labelled in words), processing error, failure with code, and a neutral cancelled state. The body is not shown until the M4 inspector.
- Test helpers `src/test/fake-executor.ts` and `src/test/fixtures/responses.ts`; playground, result output, and page tests.
- Params, Headers, and Body tabs in the request editor. Parameter and header rows can be added, edited, removed, enabled, and disabled, with numbered labels and errors under the field they concern. Adding a row focuses its name; removing one moves focus to the Add button.
- Forbidden-header warning on header rows in browser-direct mode. It does not block Send.
- Body editor with a None, JSON, or Text type and a `Content-Type` hint. For GET the controls are disabled and the content is kept but not sent (ADR-017). With None the editor is hidden and its content kept.
- After a failed Send, the editor switches to the tab holding the first error, and that tab is marked as having errors in text as well as with an icon.
- Tests for params, headers, body, and tab selection, with a shared `renderPlayground` helper in `src/features/playground/test-utils.tsx`.
- `.gitattributes` enforcing LF line endings, so `format:check` passes on Windows checkouts with `core.autocrlf`.
- ADR-023 to ADR-025; OD-6 and OD-7 resolved. FR-05 now includes previews of raster image responses.
- `image` body class for declared PNG, JPEG, GIF, WebP, AVIF, BMP, and ICO responses, with the bytes kept base64-encoded in `imageBase64` (ADR-024). SVG stays text.
- `src/domain/response/base64.ts` (`bytesToBase64`, `base64ToBytes`), `json-tokens.ts` (`tokenizeJson`, `formatJson`, `tokensToText`), and `display.ts` (`FORMAT_LIMIT_BYTES` of 256 KB, `isWithinFormatLimit`), with unit tests.
- Response inspector in `src/features/playground/components/response/`, replacing the temporary result output. A status line states the outcome in words and is the only live region. Overview shows the summary and the normalized response as highlighted JSON, without `parsedBody` and with image data replaced by a placeholder. Body shows formatted, highlighted JSON up to 256 KB and plain text above it with a note, raw text with the processing error for malformed JSON, text bodies including HTML as text, an image preview through an object URL that is revoked on unmount, and explicit messages for empty, binary, and undecodable bodies. Metadata lists status, status text, duration, decoded size, content type, strategy, outcome, a headers table, and the CORS header note in browser-direct mode. Copy buttons confirm inline with "Copied" or "Copy failed".
- `src/features/playground/response-view.ts`: byte and duration formatting, outcome wording, the Body tab decision (`bodyView`), and the Overview value (`overviewValue`), with unit tests. Component tests for each tab, the image preview, and the copy button.
- ADR-026 to ADR-028 and open item OD-12: user-saved templates in IndexedDB, optional passphrase encryption per template, and a guide with a public API directory instead of predefined examples.
- FR-09 (guide and public API directory) in `REQUIREMENTS.md`; M5 is now "Saved Templates and Guide" in `PROJECT_PLAN.md`.
- `src/domain/templates/`: stored-template schemas for plain and encrypted records (`model.ts`), name and passphrase rules, the 50-template limit, and template error codes with user-safe messages (`errors.ts`), with unit tests.
- `src/features/templates/template-store.ts`: an IndexedDB adapter that validates every record it reads, skips and counts damaged ones, refuses duplicate names, missing records, and a 51st template in the same transaction as the write, and maps quota errors to `STORAGE_FULL`. Tests run against `fake-indexeddb`.
- `src/features/templates/template-crypto.ts`: PBKDF2-SHA-256 key derivation (600,000 iterations, 16-byte salt) and AES-GCM encryption (12-byte IV, template id as additional data) through Web Crypto, with tests for the round trip, wrong passphrases, altered data, and moved ciphertext.
- Dev dependency `fake-indexeddb` 6.2.8 and the fixture `src/test/fixtures/templates.ts`.
- Templates UI in `src/features/templates/`: the `useTemplates` hook (store connection, list, unlocked keys in memory, injectable services), a saved-templates panel (sidebar on wide screens, collapsible on small ones) with load, rename in place, lock, and delete with confirmation, Save and Save as new next to Send, a save dialog with name, storage choice (no default), passphrase and confirmation, and the plain-text warning, an unlock dialog, a "Delete damaged records" action, and a loaded-template line with a "Modified" marker.
- `removeDamaged()` on the template store and the `LOCKED` template error code.
- shadcn/ui components `dialog` and `alert-dialog` (no new npm dependency; they use `radix-ui`).
- Test helper `src/test/template-services.ts` and tests for the hook and the templates UI in `src/features/playground/templates.test.tsx`.
- ADR-029; OD-12 resolved: "Try it" links to `/?sample=<id>`.
- Public API directory at `/apis`: 81 free APIs that work browser-direct, in 11 categories, each with its base URL, key requirement, browser-direct support, last-checked date (2026-11-28), sample request, documentation link, and a "Try it" link. Every sample and documentation link was checked against the live service on 2026-11-28. Data in `src/features/guide/public-apis.ts`, with tests that every sample passes `requestSchema`.
- Site header on every page with the RestLab name and links to the Playground and Public APIs; the current page is marked with `aria-current="page"`.
- `src/features/playground/sample-loader.tsx`: loads the sample named in the URL into the editor without sending it, then removes the parameter. It renders inside a Suspense boundary, so the rest of the playground stays prerendered.
- `src/test/next-navigation.ts` and a `next/navigation` mock in `src/test/setup.ts`; tests for the directory data, the directory page, the header, and loading samples.
- Guide at `/guide`: a table of contents and five topic pages at `/guide/<topic>`, prerendered with `generateStaticParams`: sending a first request; parameters, headers, and body; reading the response; execution strategies and CORS; saved templates with their storage and encryption limits. Each page has a topic list and previous and next links. An unknown topic returns the not-found page. Topics in `src/features/guide/guide-topics.ts`, content as plain TSX in `src/features/guide/content/`.
- A Guide link in the site header, and "New here? Read the guide or try a public API." in the empty response area, outside the status live region.
- Tests for the guide topics, the guide pages (every link in a topic points to an existing page or directory sample), the Guide header link, and the empty response area links.
- Search on the public API directory: a "Search APIs" field that filters entries as you type by name, description, category, and base URL, ignoring case and accents and requiring every word. Categories without matches and their links are hidden, and a status line announces the count or that nothing matches. `searchPublicApis` in `src/features/guide/search-public-apis.ts` and the `PublicApiSearch` Client Component, with unit and component tests.
- `src/server/proxy/`: the server side of proxy execution. It has the destination and address policy, a validating DNS lookup, the `node:http`/`node:https` transport with decompression and a decoded size limit, redirect handling, the header policy, checks on incoming calls, and `executeProxy`, which returns the proxy envelope.
- ADR-031; OD-3, OD-4, and OD-5 resolved: proxy limits, redirect handling, and incoming checks.
- Tests for every `server/proxy` module, a local HTTP server for the transport tests (`src/test/upstream-server.ts`), and an empty `server-only` stand-in for Vitest (`src/test/server-only.ts`, mapped in `vitest.config.mts`).
- Root layout with `<html lang="en">`, `<body>`, global CSS import, and page metadata; placeholder home page.
- `POST /api/execute` (`src/app/api/execute/route.ts`) with `handleExecute` in `src/server/proxy`: runs the incoming checks and the proxy, and answers with the envelope, its HTTP status, and `Cache-Control: no-store`. `log.ts` writes one line per call with the outcome and the requested host only. Tests cover the handler contract, what is forwarded, and what is logged.
- `src/execution/proxy-executor.ts`: posts the request to the proxy, checks the reply against `proxyEnvelopeSchema`, and returns the same `ExecutionResult` as the browser executor. It waits 30 s (`PROXY_CALL_TIMEOUT_MS`).
- Strategy selector "Send from" in the request editor (`strategy-select.tsx`): Browser-direct by default, or Backend proxy. `src/execution/execute-request.ts` runs the executor of the chosen strategy and never falls back to the other.
- Hints after a browser-direct `NETWORK_ERROR` (CORS), a proxy `NETWORK_ERROR` (the RestLab server did not answer), and a proxy `DESTINATION_BLOCKED` (public addresses on ports 80 and 443 only), with a link to the guide.
- Warnings on the Headers tab for headers the proxy drops, when Backend proxy is selected (`src/domain/request/proxy-headers.ts`).
- React Compiler in component tests (ADR-032), with the dev dependencies `@rolldown/plugin-babel` 0.3.2 and `@babel/core` 7.29.13, and `src/test/compiler-probe.tsx` with a test that fails if the compiler stops running.
- Template error code `INSECURE_PAGE`.
- Light and dark themes with a "Theme" select in the header: System (default), Light, or Dark. The choice is stored in the `theme` cookie, and choosing System deletes it. A script in `<head>` applies the theme before the first paint, so pages stay prerendered and do not flash (`src/features/theme/`). Scrollbars and native controls follow the theme.
- A "Page not found" page that follows the chosen theme and links to the playground, the guide, and the public APIs. The built-in page followed the system setting only.
- ADR-033; OD-8 resolved.
- Resizable split layout in the playground: from 1280 px the editor and the response are side by side with a divider that can be dragged or moved with the keyboard (`split-pane.tsx`, ADR-034). Below that they are stacked as before. Nothing is reset when the window changes size.
- `src/test/system-theme.ts`, a stand-in for `matchMedia` in jsdom tests, and tests for the theme script and select.
- Security headers on every path: `X-Content-Type-Options: nosniff` and a Content-Security-Policy that stops other sites from framing the app (ADR-035).
- A rate limit in the proxy: 60 calls in a minute and 10 at once for all visitors together, with the failure code `RATE_LIMITED` (429), a hint in the response area, and a note in the guide (ADR-037).
- Accessibility checks with `axe-core` 4.14.1 in the component tests (ADR-038).
- ADR-037 and ADR-038; OD-9 and OD-11 resolved. The deployment target is Vercel.

### Fixed

- Keyboard focus returns to the button that opened a template dialog when it closes. It went to the top of the page, because the dialogs are opened without a Radix trigger. Lock now moves focus to the template, and deleting damaged records moves it to the panel heading.
- The proxy no longer accepts calls from itself. It marks every upstream request with `RestLab-Proxy: 1` and refuses calls that have the header (ADR-036).
- An encrypted template with a corrupted iteration count is reported as damaged, instead of making the unlock dialog hang (ADR-027 note).
- `npm audit` is clean: `cross-spawn` 7.1.2 and `shadcn` 4.23.1 with its `ts-morph` and `minimatch`, in the lockfile only.
- The proxy also blocks the special-purpose ranges `192.88.99.0/24`, `100:0:0:1::/64`, `2001::/23` (before, only Teredo in it), `3fff::/20`, and `5f00::/16`, after a comparison with the IANA registries.
- Contrast: grey text on muted backgrounds, error text, the Delete button, field borders, and the focus indicator now meet WCAG AA in both themes.
- Every focused element has a visible outline. Tab panels had none, and most rings were too faint.
- Screen readers hear why a request was not sent, and why saving, unlocking, or renaming a template was refused. In the template dialogs and the rename field, focus also returns to the field.
- The response code block is a named region, because a name on a plain `<pre>` may be ignored.
- The Metadata tab is readable in a narrow pane: labels stand above their values, and the header table wraps instead of scrolling inside itself.
- After loading a template or a "Try it" sample, or after Save, the production build disconnected the editor from the form. The URL field was empty after a load, and Send sent the old request instead of the user's edits.
- Working on while a save is still running is safe. An edit made meanwhile stays marked as modified, and a template loaded meanwhile stays loaded. Before, the editor could be attached to the saved template with the other one's content, and the next Save would overwrite it.
- A small but deeply nested JSON response no longer breaks the page. It is shown as plain text with a note (ADR-023 note).
- A proxied request no longer waits forever when the destination answers `101 Switching Protocols`. It fails with `UPSTREAM_UNREACHABLE`.
- Header values with characters outside Latin-1 are reported next to the field before sending, instead of failing as `NETWORK_ERROR` with a CORS hint.
- On a page without HTTPS, where browsers leave out Web Crypto, saving a template says why it is not possible instead of doing nothing.
- Half of a surrogate pair in a parameter no longer breaks the final URL preview.
- The proxy follows redirects whose `Location` has raw UTF-8 characters, and reads `deflate` bodies without a zlib header, as browsers do.
- The guide says where the response appears today, and that templates keep the strategy.

### Changed

- Documentation compared with the code at the end of the MVP. `README.md` describes the features, the two ways to send, and the limits. `ARCHITECTURE.md` §2 no longer lists every file, and `PROGRESS.md` §1 is a short summary.
- The request bar follows the width of its pane: the buttons move below the method and URL when the pane is narrow, also on phones.
- The header and every page share a maximum width of 100rem instead of 80rem.
- The proxy validates incoming requests through `validateRequest`, with the same behavior.
- `README.md` and `TECH_STACK.md` state the Node.js versions the tests need. The ADR index in `DECISIONS.md` lists every record again, and outdated statements in `ARCHITECTURE.md`, `UI_UX_GUIDELINES.md`, and `PROGRESS.md` are corrected.
- Documentation location settled as root `docs/`, with application code under `src/` (ADR-001, ADR-002).
- Tailwind integration moved from `@tailwindcss/turbopack` to `@tailwindcss/postcss` (ADR-003); the `turbopack.rules` CSS entry was removed from `next.config.ts`. Rationale corrected on 2026-11-24.
- Path alias `@/*` now points at `./src/*` (ADR-001).
- `@types/node` raised from `^20` to `^22`, required by Vitest 5.
- `ARCHITECTURE.md` §4 allows `app → lib`.
- `ARCHITECTURE.md`: repository state lists the domain and execution files; the planned `execution/normalize` module is dropped because executors use `normalizeResponse` from `domain/response`.
- `API_INTEGRATION.md` §2.1 and §2.3: query values are encoded with `encodeURIComponent` (`%20` for spaces); header values containing CR, LF, or NUL fail validation.
- `vite-tsconfig-paths` replaced by Vite's native `resolve.tsconfigPaths` (ADR-019 note).
- ADR-009 (proxy envelope) accepted; field names remain open.
- ADR-009 field names fixed and OD-1 resolved; `API_INTEGRATION.md` §6.2 and `ARCHITECTURE.md` §6.4 name the fields.
- Documentation finalized on 2026-11-24: statuses updated to match the repository, error categories aligned, inspector tabs defined, headers model corrected to match Fetch, execution plan revised in `PROJECT_PLAN.md`.
- Existing files formatted with Prettier.
- The home page renders the playground below the heading instead of a placeholder.
- `src/test/setup.ts` adds a no-op `ResizeObserver` when it is missing, because jsdom lacks it and Radix Checkbox needs it.
- Test names reference the requirements they cover: every top-level `describe`, and every `test` outside one, ends with its requirement IDs, for example `(FR-01)` (`TESTING_STRATEGY.md` §6).
- The existing "does not decode binary types" test uses `application/octet-stream`, because `image/png` is now an image.
- `API_INTEGRATION.md` §4.2 to §4.4, `ARCHITECTURE.md` §10, `UI_UX_GUIDELINES.md` §4, and `TESTING_STRATEGY.md` §4 describe image bodies, the display limit, and formatting from the raw text.
- `UI_UX_GUIDELINES.md` §4 describes the status line, the default tab, what Overview leaves out, and what copy copies.
- FR-03 is now saved request templates instead of predefined presets. FR-07, NFR-05, the MVP scope, the out-of-scope list, and the acceptance criteria follow. `SYSTEM_DESIGN.md` §9, `ARCHITECTURE.md` (§2, §4, §5, §6.7 to §6.9, §7, §9), `UI_UX_GUIDELINES.md` (§2 navigation and panel, §3 saved templates, new §11), `API_INTEGRATION.md` §6.5 and §7, `TESTING_STRATEGY.md`, `TECH_STACK.md` §5 and §7, `PROJECT_OVERVIEW.md`, `ROADMAP.md`, and the storage rule in `AGENTS.md` updated to match. ADR-006 and ADR-018 have dated notes.
- `requestShape` is exported from `src/domain/request/schema.ts` so stored templates can check structure without the field rules.
- The playground renders the templates panel beside the editor, and the request bar takes extra actions after Send. The page is wider (`max-w-7xl`).
- The playground keyboard test now checks the full order: the templates panel toggle, method, URL, Send, and Save. The playground tests use an in-memory template store.
- `UI_UX_GUIDELINES.md` §2 and §3 and `ARCHITECTURE.md` §2 and §6.7 describe the templates UI as built.
- Documentation brought in line with the code: `ARCHITECTURE.md` §2 repository state re-verified and the stale M0 notes removed; `ARCHITECTURE.md` §9 and an ADR-010 note describe Send turning into Cancel instead of being disabled; `API_INTEGRATION.md` §8 no longer lists the resolved OD-1; the outdated "no product features" note removed from this file.
- The home page heading is now visually hidden ("RestLab playground"), because the header shows the RestLab name. Loading a template and loading a sample share one path in the playground.
- `ARCHITECTURE.md` §2, §5, and §6.8, `UI_UX_GUIDELINES.md` §11, and `TESTING_STRATEGY.md` §6 describe the directory, the header, the sample loader, and the router mock.
- The `next/navigation` mock also provides `notFound`, which throws like the real one. `ARCHITECTURE.md` §2, §5, and §6.8, `UI_UX_GUIDELINES.md` §11, and `TESTING_STRATEGY.md` §6 describe the guide pages.
- The directory entry list moved into the `PublicApiSearch` Client Component, and the entry markup into `public-api-entry.tsx` unchanged; the page is still fully prerendered. `ARCHITECTURE.md` §2, §6.8, and §7, an ADR-028 note, `UI_UX_GUIDELINES.md` §11, and `TESTING_STRATEGY.md` §4.1 and §4.4 describe the search.
- ADR-030; OD-2 resolved: the proxy's upstream requests use `node:http`/`node:https` with a validating `lookup` instead of Fetch, confirmed by a spike. ADR-011 has a dated note. `API_INTEGRATION.md` §6.4 item 7 and §4.2 (server header list), `ARCHITECTURE.md` §6.5, `TECH_STACK.md` §4, and the `PROJECT_PLAN.md` risk table describe the transport.
- `API_INTEGRATION.md` §6.2 to §6.5 state the final proxy values and rules, with nothing left marked Proposed. `ARCHITECTURE.md` §2 and §6.5 and `TESTING_STRATEGY.md` §4.3 and §6 describe the proxy modules and their tests.
- The proxy sends `User-Agent: RestLab` unless the user sets one (ADR-031 note), and the success envelope leaves out `parsedBody` (ADR-009 note). `API_INTEGRATION.md` §3 and §6, `ARCHITECTURE.md` §2, §6.4, §6.5, and §7, and `TESTING_STRATEGY.md` §4 and §7 describe the endpoint, and correct how `OPTIONS` is answered.
- The manual browser checks of M3 to M5 are deferred to M8 (`PROJECT_PLAN.md`, `PROGRESS.md` §7).
- The `NETWORK_ERROR` message no longer mentions CORS, which cannot be the cause when the proxy ran. The list of headers the proxy drops moved from `server/proxy/header-policy.ts` to `domain/request`, with the same behavior.
- The guide pages on strategies and on headers describe the backend proxy. `UI_UX_GUIDELINES.md` §3 and §4, `ARCHITECTURE.md` §2, §5, §6.4, and §6.5, `API_INTEGRATION.md` §2, §5, and §6.5, and `TESTING_STRATEGY.md` §4 describe the selector, the hints, and the warnings.

### Removed

- Unused code: `isFailureCode` and the types `ProxySuccessEnvelope`, `ProxyFailureEnvelope`, `EncryptionParams`, and `StorageChoice`.
- Dev dependency `@tailwindcss/turbopack`.
- The temporary `execution-output` component and its test, replaced by the response inspector.
- Generic presets and the preset picker from the plan (ADR-026, ADR-028).
