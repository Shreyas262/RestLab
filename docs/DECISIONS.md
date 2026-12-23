# Decisions

**Status:** Living document · **Last reviewed:** 2026-12-04

## 1. Purpose

This file records significant architectural and project decisions as Architecture Decision Records (ADRs). It captures what was decided, why, and what follows from it, so later work does not reopen settled questions without a reason. It also holds the single register of decisions that are still open (§5).

Related documents: `ARCHITECTURE.md`, `SYSTEM_DESIGN.md`, `TECH_STACK.md`, `API_INTEGRATION.md`.

## 2. How to Use This File

- One ADR per decision. Number sequentially. Never renumber.
- **Status:** Proposed, Accepted, or Superseded by ADR-NNN.
- Do not edit an accepted ADR to change its decision. Write a new ADR that supersedes it and update the old one's status. Factual corrections to context are allowed as a dated note.
- Keep each record short. Link to other documents rather than copying them.
- When an open item in §5 is decided, write the ADR and remove the item from §5.

Template:

```
## ADR-NNN: Title
- Status:
- Date:
- Context:
- Decision:
- Consequences:
- Alternatives considered:
```

## 3. Index

| ADR | Title                                                        | Status   |
| --- | ------------------------------------------------------------ | -------- |
| 001 | Use a `src/` directory                                       | Accepted |
| 002 | Keep documentation in root `docs/`                           | Accepted |
| 003 | Integrate Tailwind through `@tailwindcss/postcss`            | Accepted |
| 004 | Enable React Compiler; no manual memoization by default      | Accepted |
| 005 | Hybrid execution with explicit strategy selection            | Accepted |
| 006 | One request model with shared Zod schemas                    | Accepted |
| 007 | Preserve raw response; derive parsed data separately         | Accepted |
| 008 | Separate error categories; HTTP errors are responses         | Accepted |
| 009 | Proxy envelope separates proxy status from upstream status   | Accepted |
| 010 | Execution state machine with per-execution abort             | Accepted |
| 011 | Minimal dependencies: native Fetch, no Redux                 | Accepted |
| 012 | Layered structure with enforced dependency direction         | Accepted |
| 013 | Enforce server-only code with `import "server-only"`         | Accepted |
| 014 | Response size is the decoded body bytes read                 | Accepted |
| 015 | In-house JSON highlighting, no library                       | Accepted |
| 016 | Keep Cache Components and Partial Prefetching enabled        | Accepted |
| 017 | Optional body for DELETE; GET never sends a body             | Accepted |
| 018 | Theme toggle with a preference cookie                        | Accepted |
| 019 | Vitest with jsdom for component tests                        | Accepted |
| 020 | Browser-direct by default; strategy selector ships with M6   | Accepted |
| 021 | Enforce import direction with ESLint `no-restricted-imports` | Accepted |
| 022 | Continuous integration with GitHub Actions                   | Accepted |
| 023 | Plain text above a 256 KB display limit                      | Accepted |
| 024 | Preview raster image responses                               | Accepted |
| 025 | Format JSON from the raw text, not the parsed value          | Accepted |
| 026 | User-saved request templates in IndexedDB                    | Accepted |
| 027 | Optional passphrase encryption per template                  | Accepted |
| 028 | In-app guide and public API directory                        | Accepted |
| 029 | "Try it" uses a search parameter                             | Accepted |
| 030 | Proxy transport with a validating `lookup`                   | Accepted |
| 031 | Proxy limits, redirects, and incoming checks                 | Accepted |
| 032 | Run React Compiler in component tests                        | Accepted |
| 033 | Apply the theme with an inline script before the first paint | Accepted |
| 034 | In-house divider between editor and response                 | Accepted |
| 035 | Security headers without a script policy                     | Accepted |
| 036 | A marker header stops the proxy from calling itself          | Accepted |
| 037 | Deploy to Vercel, with a shared rate limit in the proxy      | Accepted |
| 038 | axe checks in component tests, no coverage target            | Accepted |
| 039 | No proxy on Vercel; users run RestLab themselves             | Accepted |
| 040 | Black and white look with panels, and a theme menu           | Accepted |
| 041 | Ask before replacing edits, and keep the last response       | Accepted |
| 042 | The browser asks before unsaved edits are left behind        | Accepted |
| 043 | Panels fill the window, with a compact request panel         | Accepted |
| 044 | Import curl commands from bash and cmd, copy for bash        | Accepted |
| 045 | Search the response body with the Custom Highlight API       | Accepted |
| 046 | Download any body, with higher limits for PDF and ZIP        | Accepted |
| 047 | Request history in memory only                               | Accepted |
| 048 | Authentication as one field of the request                   | Accepted |
| 049 | Common headers in the Add header menu                        | Accepted |
| 050 | A template needs a URL                                       | Accepted |
| 051 | Clear the response after a question                          | Accepted |
| 052 | A guide in two parts, with cited sources                     | Accepted |
| 053 | Directory filters and leaner entries                         | Accepted |
| 054 | A site footer and three information pages                    | Accepted |

## 4. Records

## ADR-001: Use a `src/` directory

- Status: Accepted
- Date: 2026-11-20
- Context: Next.js treats `src/` as optional and is unopinionated about where application code lives. The repository already uses `src/app`.
- Decision: All application code lives under `src/`. Configuration and `docs/` stay at the repository root.
- Consequences: Import aliases and tooling paths must point at `src/`. Config files remain visually separate from application code.
- Alternatives considered: Root-level `app/` and shared folders.

## ADR-002: Keep documentation in root `docs/`

- Status: Accepted
- Date: 2026-11-20
- Context: Documentation is the single source of truth for the project. The docs were briefly under `src/docs/`.
- Decision: Documentation lives in `docs/` at the repository root and is tracked in Git.
- Consequences: Docs are not part of the application source tree.
- Alternatives considered: Keeping `src/docs/`.

## ADR-003: Integrate Tailwind through `@tailwindcss/postcss`

- Status: Accepted
- Date: 2026-11-20
- Context: `package.json` listed `@tailwindcss/turbopack`. The official Next.js and Tailwind installation guides use `@tailwindcss/postcss` with a `postcss.config.mjs`. The project rule is to follow official documentation for version-sensitive setup.
- Decision: Follow the official guides. Use `@tailwindcss/postcss`.
- Consequences: Remove `@tailwindcss/turbopack` and the `turbopack.rules` entry in `next.config.ts`, install `@tailwindcss/postcss` and `postcss`, and add `postcss.config.mjs`. Check the guide again at the time of the change, since the installed versions are recent.
- Alternatives considered: Keeping `@tailwindcss/turbopack`.
- Note (2026-11-24): `@tailwindcss/turbopack` is an official Tailwind Labs package (repository `tailwindlabs/tailwindcss`), so the original reason "not in the official guides" was imprecise. The decision stands because the Next.js 16.4.6 CSS guide (`node_modules/next/dist/docs/01-app/01-getting-started/11-css.md`) documents `@tailwindcss/postcss`.

## ADR-004: Enable React Compiler; no manual memoization by default

- Status: Accepted
- Date: 2026-11-20
- Context: `babel-plugin-react-compiler` is installed and `reactCompiler: true` is set in `next.config.ts`.
- Decision: Rely on React Compiler for memoization. Do not add `useMemo`, `useCallback`, or `memo` unless profiling shows a need.
- Consequences: Components must follow the Rules of React so the compiler can optimize them. Any manual memoization added later needs a measured justification. Build or lint output should be checked for compiler bailouts on critical components.
- Alternatives considered: Manual memoization throughout.

## ADR-005: Hybrid execution with explicit strategy selection

- Status: Accepted
- Date: 2026-11-20
- Context: Browser-direct execution is simple but blocked by CORS for many APIs. A backend proxy avoids CORS but adds latency and SSRF risk. API source (predefined or user URL) does not determine which strategy works. See `SYSTEM_DESIGN.md` §3 and §5.
- Decision: Support both strategies. The user selects the strategy explicitly. The application never switches strategy silently after a failure.
- Consequences: The UI needs a strategy selector. Guidance (such as a CORS hint) may be shown but must not change the strategy on its own. The proxy must be hardened before it is exposed beyond development.
- Alternatives considered: Proxy-only; browser-only; automatic fallback from browser to proxy.

## ADR-006: One request model with shared Zod schemas

- Status: Accepted
- Date: 2026-11-20
- Context: The UI edits URL, method, parameters, headers, and body in separate sections, but execution, presets, and validation need one consistent representation.
- Decision: Define one domain-level request model. Express its validation as Zod schemas used by React Hook Form on the client and re-applied by the Route Handler on the server.
- Consequences: Client validation is a convenience; server validation is the control. Presets are data conforming to the same model. Schemas live in the domain layer with no React or Next.js imports.
- Alternatives considered: Separate form and execution models; client-only validation.
- Note (2026-11-27): Presets were replaced by user-saved templates (ADR-026). Stored templates use the same model; their structure is checked with `requestShape`, the schema without the field rules.

## ADR-007: Preserve raw response; derive parsed data separately

- Status: Accepted
- Date: 2026-11-20
- Context: The native Fetch `Response` has a one-time-consumable body and is not a serializable domain object. Parsing can fail.
- Decision: Read the body once and store it raw. Derive parsed data separately and only when parsing succeeds. Use one normalized response shape for both strategies, produced by a shared normalization function.
- Consequences: A parse failure never discards the raw body or metadata. Some headers are not visible in browser-direct mode and are shown as a limitation, not as empty data. Size measurement is defined in ADR-014.
- Alternatives considered: Passing the Fetch `Response` through the application; parsing before storing.

## ADR-008: Separate error categories; HTTP errors are responses

- Status: Accepted
- Date: 2026-11-20
- Context: A 404 or 500 is a valid HTTP response. Network failures, validation problems, and parsing problems are different situations that the user needs to tell apart.
- Decision: Keep four categories distinct: validation, execution, response-processing, and HTTP error response. HTTP error responses are normal responses, not failures. Validation errors never produce an execution result.
- Consequences: Types must keep these categories separate. The UI shows distinct states for each. Error messages must not expose internal details. See `ARCHITECTURE.md` §11.
- Alternatives considered: A single error type covering all failures.

## ADR-009: Proxy envelope separates proxy status from upstream status

- Status: Accepted
- Date: 2026-11-20; accepted 2026-11-24; field names fixed 2026-11-26
- Context: If the proxy returned the upstream status as its own transport status, an upstream 404 would be indistinguishable from a missing proxy route, which breaks ADR-008.
- Decision: A successful proxy call returns HTTP 200 with a normalized response, including upstream 4xx and 5xx. Proxy-level problems return a separate failure shape carrying a failure code from the shared set in `API_INTEGRATION.md` §5. The proxy executor maps both into the same execution result as the browser executor.
- Consequences: Defines the proxy contract the client and server must both follow. Exact field names are fixed when the types are written in M1.
- Alternatives considered: Passing the upstream status through as the proxy's HTTP status.
- Note (2026-11-26, closes OD-1): The envelope is `{ ok: true, response }` or `{ ok: false, error }`, where `error` is a `Failure` (`code`, `message`). The client-side `ExecutionResult` is `{ kind: "response", response }` or `{ kind: "failure", failure, strategy }`. Different discriminants keep the wire format and the internal result from being confused. Types live in `src/execution/contract`.
- Note (2026-12-02): The success envelope leaves out `parsedBody`; the proxy executor derives it from `rawBody`, so the execution result is unchanged. `JSON.stringify` overflows the stack on nesting that `JSON.parse` accepts (seen at 5,000 levels on Node 24.22), which would have turned a valid response into a failure and lost its raw body. It also roughly halves the reply for JSON (9.9 MB to 5.4 MB for a 4.5 MB body).

## ADR-010: Execution state machine with per-execution abort

- Status: Accepted
- Date: 2026-11-20
- Context: Requirements call for loading feedback, prevention of duplicate submissions, cancellation, and no permanent loading state after failures. Overlapping requests could otherwise let a stale response overwrite newer state.
- Decision: Model execution as a small state machine (idle, executing, completed with a result) owned by one hook. Create an `AbortController` per execution. Disable Send while executing. Cancel and unmount abort the current execution.
- Consequences: A cancelled or superseded request cannot update state. Timeouts and aborts map to the `TIMEOUT` and `CANCELLED` failure codes. The state shape is easy to test without rendering components.
- Alternatives considered: Independent boolean flags for loading and error; disabling the button only.
- Note (2026-12-04): Next.js hides a page instead of unmounting it when the user opens another one (ADR-016), and keeps its state. The request was aborted but the state stayed "executing", so the page showed Cancel until a reload, and Cancel did nothing. Leaving the page now settles the state as `CANCELLED`.
- Note (2026-12-03): Extended by ADR-041. While executing and after Cancel, the state also holds the last response.
- Note (2026-11-27): "Disable Send while executing" is implemented as one button that reads Cancel while executing (`UI_UX_GUIDELINES.md` §3), and the hook ignores any Send that arrives before the current execution settles. Cancel settles the state to `CANCELLED` at once, without waiting for the executor.

## ADR-011: Minimal dependencies: native Fetch, no Redux

- Status: Accepted
- Date: 2026-11-20
- Context: `TECH_STACK.md` requires dependencies to be justified by actual requirements. The MVP has no persistence and a small state surface.
- Decision: Use native Fetch in both the browser and the Route Handler. Use React state and Hook Form for state, with Context only if props cannot reasonably carry shared state. Do not use Redux or an HTTP client library for the MVP.
- Consequences: Timeouts, aborts, and body handling are written against Fetch directly. The DNS rebinding decision (OD-2) may require a non-Fetch upstream transport in the proxy; if so, it gets its own ADR that amends this one.
- Alternatives considered: Redux Toolkit; Axios or similar HTTP client.
- Note (2026-11-28): Amended by ADR-030. The proxy sends upstream requests with `node:http`/`node:https`; browser-direct execution keeps Fetch.

## ADR-012: Layered structure with enforced dependency direction

- Status: Accepted
- Date: 2026-11-20
- Context: The design requires domain logic independent of React, both execution strategies sharing one result contract, and server-only code kept out of the client bundle.
- Decision: Keep `app/` for routing only. Place domain, execution, server, and feature code in separate folders under `src/`, with the import directions defined in `ARCHITECTURE.md` §4.
- Consequences: Domain code is unit-testable without React. Enforcement is defined in ADR-013 and ADR-021.
- Alternatives considered: Colocating logic inside route folders; a flat shared folder.

## ADR-013: Enforce server-only code with `import "server-only"`

- Status: Accepted
- Date: 2026-11-24
- Context: Proxy code must never reach the client bundle. The Next.js 16.4 docs (Server and Client Components) state that Next.js handles `server-only` imports internally and installing the package is optional.
- Decision: Every entry module in `src/server/` starts with `import "server-only"`. Do not install the `server-only` package unless lint flags the import as an extraneous dependency.
- Consequences: An accidental client import fails at build time. No new dependency.
- Alternatives considered: Convention and review only; installing the package up front.

## ADR-014: Response size is the decoded body bytes read

- Status: Accepted
- Date: 2026-11-24
- Context: `Content-Length` can be missing or describe compressed bytes. Both executors read the body as bytes anyway (ADR-007), so the count is always available when a response exists.
- Decision: Size is the number of decoded body bytes actually read. It is shown for every Response result and labelled as the decoded body size. Failure results have no size.
- Consequences: Size can differ from bytes on the wire. The same byte count drives the response-size limit.
- Alternatives considered: Using `Content-Length`; showing size only in proxy mode.

## ADR-015: In-house JSON highlighting, no library

- Status: Accepted
- Date: 2026-11-24
- Context: The MVP highlights JSON only. Highlighting libraries add bundle weight and usually need lazy loading. Some produce HTML strings, which conflicts with the rule against injecting HTML.
- Decision: Write a small tokenizer over the formatted JSON text that returns React elements (text inside styled spans). No highlighting library.
- Consequences: No dependency, no `dangerouslySetInnerHTML`, easy to test. Large bodies above the display threshold (OD-6) skip highlighting. Revisit if other languages need highlighting.
- Note (2026-11-27): The threshold is 256 KB (ADR-023). The same tokenizer also formats the JSON (ADR-025); it lives in `src/domain/response/json-tokens.ts`.
- Alternatives considered: Shiki, Prism-based libraries, highlight.js.

## ADR-016: Keep Cache Components and Partial Prefetching enabled

- Status: Accepted
- Date: 2026-11-24
- Context: `next.config.ts` sets `cacheComponents: true` and `partialPrefetching: true`. Partial Prefetching changes what `<Link>` prefetches and only works with Cache Components. RestLab has one page and no links.
- Decision: Keep both flags as configured.
- Consequences: Partial Prefetching has no effect today. With Cache Components, request-time data such as cookies must be read inside a `<Suspense>` boundary or in client code; this matters for the theme cookie (ADR-018). `GET` Route Handlers follow the page caching model; RestLab's proxy is `POST` only.
- Alternatives considered: Removing both flags to stay on the default model.
- Note (2026-12-04): RestLab now has several pages with links between them (ADR-028), so Partial Prefetching applies to them. The decision stands.

## ADR-017: Optional body for DELETE; GET never sends a body

- Status: Accepted
- Date: 2026-11-24
- Context: `fetch` rejects a GET with a body but allows one on DELETE. Some APIs expect a DELETE body; others ignore it.
- Decision: The body type is `none`, `json`, or `text`. POST, PUT, PATCH, and DELETE accept an optional body. For GET the body editor is disabled and any text is kept but not sent.
- Consequences: Switching methods never loses typed content. Validation does not block GET because of leftover body text.
- Alternatives considered: Never sending a DELETE body; failing validation for GET with a body.

## ADR-018: Theme toggle with a preference cookie

- Status: Accepted; the "only stored value" statement is amended by ADR-026
- Date: 2026-11-24
- Context: A developer tool should offer light and dark themes, and users who dislike the default need a visible way to change it. The MVP stores no request data.
- Decision: Provide a theme toggle. The default follows the operating system preference. The user's explicit choice is stored in a single first-party cookie holding only the theme value. This is the only stored value in the MVP; the "no persistence" rule applies to request data.
- Consequences: The theme must be applied before first paint to avoid a flash of the wrong theme. How to read the cookie under Cache Components (ADR-016), and whether a library is warranted, is open item OD-8, decided in M7. The cookie is not `HttpOnly` if client code must read it, and is never used for anything else.
- Alternatives considered: System preference only, no toggle; `localStorage`.
- Note (2026-11-27): ADR-026 adds user-saved templates in IndexedDB, so the cookie is no longer the only stored value. The cookie still holds only the theme.
- Note (2026-12-02): OD-8 is resolved by ADR-033. The toggle is a select with System, Light, and Dark.

## ADR-019: Vitest with jsdom for component tests

- Status: Accepted
- Date: 2026-11-24
- Context: The Next.js 16.4 Vitest guide uses `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, and `vite-tsconfig-paths`. It notes Vitest does not support async Server Components.
- Decision: Follow the Next.js guide. Use the Node environment for domain, execution, and server tests, and jsdom for component tests.
- Consequences: Async Server Components are covered by end-to-end tests later, not by Vitest. Each package is still approved individually in M0.
- Alternatives considered: happy-dom; Jest.
- Note (2026-11-25): `vite-tsconfig-paths` is not used. Its dependency `tsconfck` is marked unmaintained, and Vite 8 resolves tsconfig paths natively with `resolve.tsconfigPaths: true`. The two environments are configured as Vitest projects in `vitest.config.mts`: `unit` (Node) runs `*.test.ts`, `dom` (jsdom) runs `*.test.tsx`. `@types/node` was raised to `^22` because Vitest 5 requires it.

## ADR-020: Browser-direct by default; strategy selector ships with M6

- Status: Accepted
- Date: 2026-11-24
- Context: ADR-005 requires an explicit strategy choice but no default was set. The proxy is built in M6, after the request editor (M3).
- Decision: Browser-direct is the default strategy. The strategy selector is added in M6 together with the proxy, so the UI never offers an option that does not work yet.
- Consequences: M3 to M5 run browser-direct only. JSONPlaceholder and DummyJSON examples work in browser-direct mode as long as they keep allowing cross-origin requests.
- Alternatives considered: Proxy by default; showing a disabled selector before M6.

## ADR-021: Enforce import direction with ESLint `no-restricted-imports`

- Status: Accepted
- Date: 2026-11-24
- Context: ADR-012 asks for the dependency direction in `ARCHITECTURE.md` §4 to be enforced, not only reviewed.
- Decision: Add per-folder `no-restricted-imports` rules to `eslint.config.mjs` that block imports against the allowed direction.
- Consequences: Violations fail `npm run lint`. No new dependency. The rules are updated whenever §4 changes.
- Alternatives considered: `eslint-plugin-boundaries` or `dependency-cruiser` (extra dependencies); review only.
- Note (2026-11-25): Implemented in `eslint.config.mjs` from an allowed-imports map that mirrors `ARCHITECTURE.md` §4. Regex patterns match both `@/layer/...` and relative `../layer/...` specifiers. An `app → lib` arrow was added to §4 because the root layout uses `cn`. `src/test/` is not restricted.

## ADR-022: Continuous integration with GitHub Actions

- Status: Accepted
- Date: 2026-11-25
- Context: OD-10 asked which checks run automatically. The repository is public on GitHub, and GitHub Actions needs no new dependency.
- Decision: `.github/workflows/ci.yml` runs on pushes and pull requests to `main`: `npm ci`, then `format:check`, `lint`, `typecheck`, `test`, and `build`, on `ubuntu-latest` with Node 24. Actions are pinned to major tags (`actions/checkout@v7`, `actions/setup-node@v7`). The token has `contents: read` only, and a newer run on the same ref cancels the older one.
- Consequences: Every check in `TESTING_STRATEGY.md` §8 item 3 runs on each push. The build downloads the Geist font from Google Fonts, so a Fonts outage can fail CI. Windows and other Node versions are not tested in CI.
- Alternatives considered: A Node 22 and 24 matrix; pinning actions to commit SHAs; no CI until M8.

## ADR-023: Plain text above a 256 KB display limit

- Status: Accepted
- Date: 2026-11-27
- Context: OD-6. Highlighting gives every JSON token its own element. Around 256 KB of JSON that is roughly 30,000 to 40,000 elements, which still renders without a noticeable freeze; well above it the page would hang. The 5 MB response limit (OD-3) still applies.
- Decision: JSON bodies whose decoded size (ADR-014) is at most 256 KB (256 × 1024 bytes) are formatted and highlighted. Above that, the raw text is shown as plain text with a note saying why. The limit is `FORMAT_LIMIT_BYTES` in `src/domain/response/display.ts`.
- Consequences: Large bodies stay readable and copyable, just unformatted. The limit is measured on the same byte count as the size shown to the user.
- Alternatives considered: 1 MB, which risks freezing the page; 256 KB with a "Format anyway" button.
- Note (2026-12-02): A second limit covers nesting. Indentation grows with the square of the depth, so 20 KB of nested brackets formatted to 200 million characters and 40 KB made the page throw. JSON whose indentation would pass 4 Mi characters (`MAX_FORMATTED_LENGTH`) is shown as plain text with its own note.

## ADR-024: Preview raster image responses

- Status: Accepted
- Date: 2026-11-27
- Context: OD-7. The MVP default was to show only metadata for binary bodies. Images are common API responses and are more useful shown than skipped. The normalized response must stay JSON-serializable, because the proxy sends it inside the envelope (ADR-009).
- Decision: A new body class, `image`, covers declared `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `image/avif`, `image/bmp`, `image/x-icon`, and `image/vnd.microsoft.icon`. For these the body bytes are kept base64-encoded in `imageBase64`. The Body tab decodes them into a `Blob`, shows it in an `<img>` through an object URL, and revokes the URL when the view goes away. The type comes from `Content-Type` only; the bytes are never sniffed. SVG stays text (`+xml`) and is never drawn. Other binary types keep the "not displayed" message. The Overview tab replaces the base64 data with a short placeholder.
- Consequences: An `<img>` never runs scripts, so the rule against rendering response content as HTML holds. Base64 adds about a third: a 5 MB image becomes about 6.7 MB of text in memory. Bytes that are not a valid image show a "could not be displayed" message. A future Content-Security-Policy must allow `img-src blob:`.
- Note (2026-12-04): ADR-046 keeps the bytes of other binary bodies too. The field is now `bodyBase64`, and those bodies can be downloaded but are still not displayed.
- Alternatives considered: Metadata only (the earlier default); keeping raw bytes in the model, which breaks JSON serialization; data URLs, which put the whole image into a DOM attribute; drawing SVG.

## ADR-025: Format JSON from the raw text, not the parsed value

- Status: Accepted
- Date: 2026-11-27
- Context: `JSON.stringify(JSON.parse(text))` changes what the server sent: numbers beyond double precision lose digits, only the last of a duplicate key survives, and escapes are rewritten.
- Decision: The Body tab formats JSON by re-indenting the tokens of the raw text (`formatJson` in `src/domain/response/json-tokens.ts`), with the same layout as `JSON.stringify(value, null, 2)`. The tokens drive highlighting too. Parsing still decides whether the body is valid JSON.
- Consequences: The formatted view shows every value exactly as received. Formatting and highlighting share one tokenizer and one set of tests.
- Alternatives considered: Formatting the parsed value with `JSON.stringify`.

## ADR-026: User-saved request templates in IndexedDB

- Status: Accepted
- Date: 2026-11-27
- Context: FR-03 asked for predefined generic presets and public API examples. A generic template with a placeholder URL saves almost nothing over the empty editor. The real need is to set up one's own request once and send it again many times while testing an API. That needs storage, which the MVP had ruled out (`REQUIREMENTS.md` §5, ADR-018).
- Decision: Predefined presets are dropped. Users save their own requests as named templates, stored only in their browser in IndexedDB (database `restlab`, object store `templates`, key `id`). A record holds an id, a name (at most 100 characters, unique ignoring case and surrounding spaces), creation and update times, and either the request (`encrypted: false`) or its ciphertext (`encrypted: true`, ADR-027). The whole request is saved, including the strategy; loading a template restores it as the user's own earlier choice. Stored requests are checked for structure only (`requestShape`), so an unfinished request can be saved; Send validates as usual. Every record is validated with Zod when read. A record that fails is skipped, counted, and can still be deleted. At most 50 templates. Templates are never sent to the server. The model lives in `src/domain/templates/`, the IndexedDB adapter in `src/features/templates/`. Tests use the dev dependency `fake-indexeddb`.
- Consequences: Request data is now stored, so ADR-018's statement that the theme cookie is the only stored value no longer holds. Templates are lost when the user clears site data, and there is no sync or export. Any script running on the RestLab origin can read unencrypted templates. A change to the record shape needs a database version bump and a migration.
- Alternatives considered: `localStorage` (synchronous, small, strings only); server storage (needs accounts); no storage (keeps the old rule but leaves the use case unsolved).
- Note (2026-12-04): A new field of the request gets a default when the template is read, without a database version bump (ADR-048).
- Note (2026-12-07): A template needs a URL. Saving is refused while it is blank; everything else may still be unfinished (ADR-050).

## ADR-027: Optional passphrase encryption per template

- Status: Accepted
- Date: 2026-11-27
- Context: Templates may hold tokens or API keys in headers. Encrypting with a key stored next to the data protects little: any script on the page can use that key, even if it cannot export it.
- Decision: When saving, the user chooses either to encrypt the template with a passphrase or to save it as plain text after a warning that it is readable by anything with access to the browser profile. Encryption uses Web Crypto with no dependency:
  - PBKDF2-HMAC-SHA-256 with 600,000 iterations, the OWASP Password Storage Cheat Sheet value (checked 2026-11-27). The count is stored per record, so it can be raised later without breaking older records.
  - A random 16-byte salt per template (the NIST SP 800-132 minimum).
  - A 256-bit AES-GCM key and a random 12-byte IV for every encryption, with the template id as additional authenticated data, so a ciphertext cannot be moved into another record.
  - The encrypted part is the whole request (URL, parameters, headers, body, strategy). The name, times, and encryption parameters stay readable so the list can be shown.
  - One passphrase per template, at least 8 characters. A wrong passphrase and altered data give the same message.
  - After unlocking, the key is kept in memory only, as a non-extractable `CryptoKey`, until the page reloads or the user locks the template. Updates re-encrypt with the same key and a new IV.
- Consequences: Encrypted templates are protected at rest: against other people using the device, copies of the browser profile, and scripts that run while the template is locked. They are not protected while unlocked. A forgotten passphrase cannot be recovered; the template can only be deleted. Unlocking takes a noticeable fraction of a second, by design. Template names are visible.
- Alternatives considered: Always encrypting with a key kept in IndexedDB (little real protection); one passphrase for all templates; Argon2id (not in Web Crypto, needs a WebAssembly dependency).
- Note (2026-12-03): A stored iteration count above 10,000,000 counts as damaged. Without a limit, a corrupted count made unlocking fail without a message or run for a very long time.

## ADR-028: In-app guide and public API directory instead of predefined examples

- Status: Accepted
- Date: 2026-11-27
- Context: Ready-made examples help first-time users, but a preset picker in the editor is harder to find than typing a URL, and is in the way for users testing their own APIs.
- Decision: The preset picker is dropped. Static guide pages explain how to use RestLab, and a directory page lists free public APIs: what each offers, base URL, whether it needs a key, whether it works browser-direct, and the date it was last checked. Each entry has a "Try it" link that opens the playground with a sample request, which stays fully editable. Samples are data that pass `requestSchema`, chosen to work browser-direct. The pages are Server Components. How "Try it" hands the sample to the playground is open item OD-12.
- Consequences: The editor stays uncluttered. Examples are reached from the navigation and the empty response area. Directory entries can go out of date, so the manual check against each real API stays.
- Alternatives considered: A preset picker in the editor (the original M5); examples only as links in the empty response area.
- Note (2026-11-28): OD-12 is resolved by ADR-029. The directory page is `/apis`.
- Note (2026-11-28): The directory has a search field. Filtering 81 entries as the user types needs a Client Component, so the entry list moved into `public-api-search.tsx`; the page itself stays a Server Component and is still fully prerendered, with the full list in the HTML. The query is not kept in the URL, which would need `useSearchParams` with a Suspense boundary and an address update on each keystroke.
- Note (2026-12-07): The guide gets a second group of concept pages with cited sources (ADR-052), and the directory gets filters and leaner entries (ADR-053).

## ADR-029: "Try it" hands the sample to the playground through a search parameter

- Status: Accepted
- Date: 2026-11-28
- Context: A "Try it" link on a static directory page must open the playground with a sample request in the editor (ADR-028). With Cache Components enabled (ADR-016), reading search parameters in a Client Component requires a Suspense boundary, and only the tree inside that boundary misses prerendering (Next.js 16.4 `useSearchParams` docs).
- Decision: "Try it" links to `/?sample=<id>`, where the id is the directory entry's slug (`sampleHref` in `src/features/guide/public-apis.ts`). The playground renders a `SampleLoader` inside `<Suspense fallback={null}>`. It renders nothing, reads the parameter with `useSearchParams`, looks the id up in the directory data, loads the sample into the form the same way a template is loaded (no template attached), and then removes the parameter with `router.replace(pathname, { scroll: false })`. The sample is never sent automatically. An unknown id is ignored and the editor keeps its default values. Samples are code, not user input, so the URL carries only an id, never a request.
- Consequences: The playground, header, and directory remain fully prerendered; only the empty loader waits for the URL. A reload after "Try it" keeps the user's edits instead of loading the sample again. Back from the playground returns to the directory. Shared links with a sample id work as long as the entry exists. Tests mock `next/navigation` in `src/test/setup.ts`, with the state in `src/test/next-navigation.ts`.
- Alternatives considered: A separate route such as `/try/[id]` with `generateStaticParams` (no Suspense, but a second playground page whose address stays on the sample after editing); encoding the whole request in the URL (long URLs, and the playground would load arbitrary requests from links); `sessionStorage` (conflicts with the storage rule in `AGENTS.md`).

## ADR-030: Proxy upstream transport is `node:http`/`node:https` with a validating `lookup`

- Status: Accepted
- Date: 2026-11-28
- Context: The proxy must connect to the address it validated (`API_INTEGRATION.md` §6.4). If the HTTP client resolves the hostname again, a DNS server can answer with an allowed address for the check and a blocked one for the connection (DNS rebinding). Native `fetch` in Node offers no way to supply the address or a lookup function without the `undici` package (OD-2).
- Decision: The proxy sends upstream requests with `request` from `node:http` and `node:https`, on a dedicated agent (or `agent: false`) so pooled sockets are not shared with other code. A custom `lookup` resolves the hostname with `node:dns` (all addresses), refuses the request with `DESTINATION_BLOCKED` if any address is blocked, and otherwise hands only the validated addresses to the connection. Blocked ranges are expressed with `net.BlockList`. The transport is injected into `server/proxy`, so tests replace it and DNS (ARCHITECTURE §6.5). No dependency is added. This amends ADR-011 for the proxy's upstream call only; browser-direct execution keeps Fetch.
- Spike (2026-11-28, Node 24.22, throwaway script, local servers plus one request to `example.com`). All checks passed:
  1. A blocked address is refused inside `lookup`, before any connection opens.
  2. The connection goes to the address `lookup` returned, and the `Host` header keeps the hostname.
  3. With the default `autoSelectFamily`, Node calls `lookup` once with `{ all: true }`. A name resolving to both allowed and blocked addresses is refused as a whole.
  4. A URL whose host is an IP literal never calls `lookup`, so literals must be validated before the request. The WHATWG `URL` parser already normalizes decimal, octal, hex, and shortened IPv4 forms to dotted quads (`http://0x7f.1/` → `127.0.0.1`) and IPv4-mapped IPv6 to `[::ffff:7f00:1]`, which the policy must check as its IPv4 equivalent.
  5. Redirects are not followed (a 302 comes back as a response). `AbortSignal.timeout` stops a hanging request, and a byte count on the stream stops an oversized one.
  6. `gzip`, `deflate`, and `br` decode with `node:zlib`; the size limit counts decoded bytes (ADR-014) and stops a 50 MB decompression bomb at 5 MB.
  7. Over HTTPS, the server name (SNI) and the certificate check use the URL's hostname, not the connected IP: `checkServerIdentity` was called with `example.com`, and the same certificate checked against the IP fails with `ERR_TLS_CERT_ALTNAME_INVALID`.
- Consequences: The proxy writes what Fetch would otherwise do: decompression (it sends its own `Accept-Encoding: gzip, deflate, br` instead of the user's, so only decodable encodings arrive), building the header list from the raw response headers in the same shape the browser executor produces, and turning the response stream into bytes under the size limit. Redirects, timeout, and size limits are written by RestLab in either design. The proxy does not use Next.js's patched `fetch`, so no framework caching applies to the upstream call.
- Alternatives considered: An `undici` `Agent` with `connect.lookup` and undici's own `fetch` (keeps Fetch semantics but adds a dependency); resolving once and requesting the IP literal with a `Host` header (breaks TLS server names and certificate checks).

## ADR-031: Proxy limits, redirect handling, and incoming checks

- Status: Accepted
- Date: 2026-12-02
- Context: The proxy needed values for its redirect, port, body, and header limits (OD-3 second half, OD-4), and the proposed content-type and origin checks needed a decision (OD-5). Because the transport does not follow redirects (ADR-030), RestLab also has to define how a redirect changes the request.
- Decision:
  - At most 5 redirects, and only ports 80 and 443. One 15-second timeout covers the whole chain.
  - An incoming body of at most 1 MiB, a final URL of at most 8,192 characters, and at most 50 forwarded headers with 8 KiB per value and 16 KiB in total.
  - Require `Content-Type: application/json`. Reject a `Sec-Fetch-Site` other than `same-origin`, and an `Origin` that does not match the request's `Host`.
  - Redirects change the method, body, and headers as Fetch does, and also drop `Cookie` when the origin changes.
  - IPv6 ranges that carry an IPv4 address (NAT64, 6to4, Teredo, IPv4-compatible) are blocked as a whole instead of being decoded.
- Consequences: The exact rules are in `API_INTEGRATION.md` §6.3 to §6.5. Five redirects leave room for a move to HTTPS, a canonical host, and a trailing slash. A custom API key header follows a cross-origin redirect, as it does in a browser. The origin check depends on `Host`, so a deployment that rewrites it must revisit the check (OD-9). It does not stop callers outside a browser, which is what rate limiting is for. The proxy sends no default `User-Agent`, so an API that requires one refuses the request unless the user sets it.
- Alternatives considered: 3 redirects (too few for common chains); returning redirects to the user without following them (differs from browser-direct); a configured allowed origin (needs a deployment target, OD-9); decoding embedded IPv4 addresses (more code for address forms that public APIs do not use).
- Note (2026-12-02): The proxy now sends `User-Agent: RestLab` unless the user sets their own. Some APIs refuse a request without one, and browsers always send one, so the same request could work browser-direct and fail through the proxy. The value is fixed; the visitor's `User-Agent` is never forwarded.
- Note (2026-12-04): An API key header named in the Auth tab is no longer sent to another origin (ADR-048). One that is only typed on the Headers tab still is.

## ADR-032: Run React Compiler in component tests

- Status: Accepted
- Date: 2026-12-02
- Context: The build compiles components with React Compiler (ADR-004), but Vitest ran them uncompiled. This hid a serious bug. `form.reset()` in React Hook Form forgets every field and relies on the next render to register them again. The compiler memoizes `register`, so after loading a template or sample, or after Save, the inputs were no longer connected to the form: the editor showed the user's edits and Send sent the old request. Every test passed.
- Decision: The `dom` project in `vitest.config.mts` runs React Compiler through `reactCompilerPreset` from `@vitejs/plugin-react`. This needs the dev dependencies `@rolldown/plugin-babel` and `@babel/core`. `src/app/` is left out, because tests call async Server Component pages outside a render, where compiled code cannot run. `src/test/compiler-probe.test.tsx` fails if the compiler stops running. Every form reset in the playground passes `keepFieldsRef: true`, which keeps the fields registered.
- Consequences: Component tests exercise the same memoization as the build. Any new `form.reset()` on a mounted form needs `keepFieldsRef`. The compiler version is the one the build uses, `babel-plugin-react-compiler`.
- Alternatives considered: Opting the form components out with `"use no memo"` (easy to forget on a new field); controlled fields everywhere (more code and renders); only browser tests (Playwright is deferred).

## ADR-033: Apply the theme with an inline script before the first paint

- Status: Accepted; the select in the header is replaced by a menu (ADR-040)
- Date: 2026-12-02
- Context: OD-8. The stored theme (ADR-018) must apply before the first paint. Reading the cookie on the server in the root layout would stop every page from being prerendered (ADR-016). React runs too late to prevent a flash.
- Decision: The root layout renders a small constant script in `<head>`. It reads the `theme` cookie, or `prefers-color-scheme` when there is none, and sets the `dark` class on `<html>`. The Next.js 16.4 guide on preventing a flash before hydration recommends this for a theme cookie. The header has a select with System (the default), Light, and Dark. Light and Dark are stored for a year with `SameSite=Lax`; System deletes the cookie. While System is selected, the page follows changes of the operating system setting. No library is used. The code is in `src/features/theme/`.
- Consequences: Every page stays prerendered. The script uses `dangerouslySetInnerHTML`, which is safe only because it is a constant; it must never contain user or response data. `<html>` has `suppressHydrationWarning`, because the script changes its class before React hydrates. A future Content-Security-Policy must allow the script by its hash. A nonce would need dynamic rendering. Without JavaScript the light theme is shown. Other open tabs pick up a new choice on their next load.
- Alternatives considered: Reading the cookie on the server (no prerendering); a two-way toggle (no way back to the system setting); `next-themes` (stores the choice in `localStorage`, which ADR-018 ruled out, and replaces very little code); CSS `light-dark()` (newer than the browsers Next.js 16 targets).

## ADR-034: In-house divider between editor and response

- Status: Accepted
- Date: 2026-12-02
- Context: M7 needs a resizable split on wide screens and a stacked layout below that (`UI_UX_GUIDELINES.md` §2). `TECH_STACK.md` named `react-resizable-panels` as a likely dependency. With such a package, the stacked layout would be a second arrangement around it, and switching between two component trees would reset the editor and the response.
- Decision: `SplitPane` in `features/playground` is a CSS grid whose two column widths come from custom properties. From 1280 px the panes are side by side with a divider; below that the same elements are stacked by CSS alone. The divider is a focusable `separator` with its position and limits: pointer dragging (mouse, touch, pen) through pointer capture, the arrow keys, Home and End, and a double-click back to the middle. Each pane keeps at least 30%. The position is not stored. The request bar follows the width of its pane with a container query, because the divider changes it without changing the window.
- Consequences: No dependency. Resizing the window never loses state. The position returns to the middle on reload; remembering it would need a change of the storage rule (ADR-018, ADR-026). jsdom has no layout, so drag tests supply the sizes, and real dragging is checked in a browser.
- Alternatives considered: `react-resizable-panels`; CSS `resize` (no keyboard use, and a handle only in the corner); a fixed split.

## ADR-035: Security headers without a script policy

- Status: Accepted
- Date: 2026-12-03
- Context: The app sent no security headers, so any site could show it in a frame and trick a visitor into clicking its controls. A full Content-Security-Policy would also limit scripts and connections. Prerendered pages (ADR-016) hold inline scripts from Next.js and the theme script (ADR-033), and a nonce would need dynamic rendering. Browser-direct requests may go to any host.
- Decision: `next.config.ts` sends two headers on every path: `X-Content-Type-Options: nosniff`, and a Content-Security-Policy with `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, and `form-action 'self'`.
- Consequences: Other sites cannot frame the app. The policy does not stop injected scripts; that still rests on never rendering response content as HTML. Pages stay prerendered, and the theme script needs no hash because there is no `script-src`.
- Alternatives considered: `script-src 'self' 'unsafe-inline'` (allows injected inline scripts, so it adds little); nonces (no prerendering); hashes through Next.js's Subresource Integrity support (experimental); `X-Frame-Options` (`frame-ancestors` replaces it).

## ADR-036: A marker header stops the proxy from calling itself

- Status: Accepted
- Date: 2026-12-03
- Context: Once RestLab is public, its own address is an allowed destination, and the origin check lets callers outside a browser through. In a simulated test, one request of 1 MiB nested 14 proxy calls. The inner calls come from the server's own address, so they would also get around a rate limit per IP address.
- Decision: The transport puts `RestLab-Proxy: 1` on every upstream request, including each redirect. The incoming checks refuse any call that has the header, with `FORBIDDEN_ORIGIN`. The header is on the list of headers the proxy drops, so a user cannot set or remove it, and the editor warns about it.
- Consequences: The check does not depend on knowing RestLab's hostnames, and works for aliases, redirects, and other RestLab deployments. Every API called through the proxy sees the header. RestLab's pages can still be requested through the proxy. A relay in between that removes the header defeats the check, so rate limiting is still needed (ADR-037).
- Alternatives considered: Comparing the destination with the incoming `Host` (misses aliases); a configured list of own hostnames (needs a deployment target); the standard `Via` header (hosting platforms add it too, and some servers stop compressing when they see it).

## ADR-037: Deploy to Vercel, with a shared rate limit in the proxy

- Status: Accepted; making the proxy available on Vercel is superseded by ADR-039
- Date: 2026-12-03
- Context: OD-9. RestLab is a portfolio project, so hosting should be free or cheap. The proxy must not be public without a rate limit. Vercel, Render, Fly.io, Railway, Netlify, and Koyeb were compared.
- Decision: The deployment target is Vercel, with the proxy available. The proxy allows 60 calls in a minute and 10 at once, for all visitors together, and refuses the rest with `RATE_LIMITED` (429). It counts only calls that passed the incoming checks. The counter is in memory in `src/server/proxy/rate-limit.ts`, with no dependency and no stored IP addresses. The client also shows a 429 without an envelope as `RATE_LIMITED`, because Vercel's firewall can answer before the proxy does.
- Consequences: One visitor can use up the proxy's limit for everyone for up to a minute; browser-direct still works. Vercel can run several instances, each with its own counter, so a firewall rule per IP address is also needed. The steps before going public are in `API_INTEGRATION.md` §6.7. Vercel's acceptable use policy (read 2026-12-03) lists "Scrape, proxy, act as a VPN" among prohibited uses for all customers. A public request proxy may fall under it, and Vercel could suspend the project. Asking Vercel first, or leaving the proxy out of the public deployment, would remove that risk.
- Alternatives considered: Render (free, one instance, no proxy ban found but the full policy could not be read, sleeps after 15 minutes); Fly.io (no general proxy ban, needs a card, and bills the whole month past $5 of usage); Railway and Netlify (both prohibit operating proxies); Koyeb (prohibits proxy anonymization services); a limit per IP address in the app (needs a trustworthy address from the host and shared storage).

## ADR-038: axe checks in component tests, no coverage target

- Status: Accepted
- Date: 2026-12-03
- Context: OD-11. Accessibility was audited once with `axe-core` in a throwaway script (M7), so a later change could undo it unnoticed. Coverage is not measured.
- Decision: Component tests run `axe-core` on the playground in its main states, the template dialogs, the guide, the directory, and the not-found page. `axe-core` 4.14.1 is now a direct dev dependency; ESLint already installed the same version. A small helper, `src/test/axe.ts`, lists the problems. There is no coverage report and no numeric target.
- Consequences: Missing names, wrong roles, and broken references fail the tests. axe accepts a placeholder as a field's name, so a missing label on such a field is not caught. jsdom has no layout, so the rules about color are off, and contrast, focus visibility, and reflow stay manual checks (`TESTING_STRATEGY.md` §7).
- Alternatives considered: `vitest-axe` or `jest-axe` (a package around a few lines of code); axe in Playwright (end-to-end tests are deferred); a coverage threshold (rewards lines run instead of behavior checked).

## ADR-039: No proxy on Vercel; users run RestLab themselves

- Status: Accepted
- Date: 2026-12-03
- Context: Vercel's acceptable use policy (updated 2026-04-21) prohibits "Scrape, proxy, act as a VPN" without defining "proxy" or exempting testing tools. A public request proxy could get the account suspended (ADR-037).
- Decision: The proxy is never available on Vercel. `next.config.ts` sets `RESTLAB_PROXY` to `off` when `VERCEL` is set, which Vercel does in its builds, and to `on` otherwise. The build inlines the value in server and client code, and nothing overrides it. Where the proxy is off, `/api/execute` refuses every call unread with `PROXY_UNAVAILABLE` (403), the client sends nothing to it, and the selector shows Backend proxy as a disabled option and says where it works. Users who need the proxy run RestLab on their own computer, with the install guide in `README.md`. The public deployment itself is postponed until after more features and UI improvements.
- Consequences: A forgotten setting cannot expose the proxy on Vercel. A public RestLab cannot call APIs that do not allow cross-origin requests. A template saved with the proxy strategy keeps it and fails with a clear message, because the strategy never changes on its own (ADR-005). Other hosts get the proxy by default, so the steps in `API_INTEGRATION.md` §6.7 apply to them.
- Alternatives considered: Asking Vercel for permission and enabling the proxy later (depends on an answer that could change); a setting that turns the proxy on or off (one mistake exposes it); leaving the option out of the selector (a template saved with it would show no strategy, and users would not learn that the proxy exists); another host (ADR-037 compared them).

## ADR-040: Black and white look with panels, and a theme menu

- Status: Accepted
- Date: 2026-12-03
- Context: The MVP put everything on one white page in grey text. Nothing separated templates, request, and response, and a 200 looked like a 500. The project owner asked for containers, more icons, a better header, and a minimalist black and white look.
- Decision: The interface uses black, white, and grey only. Color is left to what it explains: the response status, errors, and JSON. `--canvas` is the page behind white (or dark grey) panels, each with a title strip (`components/panel.tsx`, on shadcn's `card`). `--background` stays as it was, because shadcn components use it for buttons and tabs inside panels. Code is set in Geist Mono. The theme select becomes an icon button that opens a menu with the same three choices; CSS picks its icon, because the prerendered page does not know the theme. Motion is short and switched off by one rule for `prefers-reduced-motion`.
- Consequences: No new package. Status is told by words, icon, and color together. The build downloads a second font from Google Fonts (ADR-022 note on outages). The choice of theme is one click further away than in a select. The menu is not modal, so the page behind it stays available.
- Alternatives considered: One accent color, such as indigo (the owner preferred black and white); grey panels on a white page (white fields inside grey panels look disabled); a two-way theme toggle (no way back to the system setting, as in ADR-033); shadcn's `tooltip` for icon buttons (it opens whenever focus returns to a button, and `title` is enough).

## ADR-041: Ask before replacing edits, and keep the last response

- Status: Accepted; the statement that a reload does not ask is superseded by ADR-042
- Date: 2026-12-03
- Context: Loading a template or a sample replaced the editor's content without a word, and only a reload could clear it. Each Send removed the last response, so the page jumped and the place in it was lost.
- Decision: The playground asks before a template, a sample, or a new request replaces unsaved changes. Unsaved means that the form differs from what was last loaded or saved, or that its template was deleted. A line above the URL always says what the editor holds, and a short inline notice confirms each replacement. The execution state keeps the last response while the next request runs and after it is cancelled, marked as previous. Any other outcome replaces it, so a failure is never shown next to an older success.
- Consequences: One more step when switching with unsaved changes. Locking a template does not count as losing it, because it is still stored. The question arrives before the passphrase of a locked template, and the second dialog waits until the first has returned focus. The last response stays mounted, which keeps the scroll position but shows the fade-in only once. A reload still discards the editor without asking.
- Alternatives considered: Saving a draft automatically (request data may be stored only when the user saves a template, ADR-026); an undo action instead of a question (easy to miss, and gone after the next change); a toast library (inline feedback is enough, `UI_UX_GUIDELINES.md` §6); the browser's own warning on reload (its text cannot be changed, and it would also appear for trivial edits).
- Note (2026-12-04): What the editor holds is now shown in the title strip of the request panel, not in a line above the URL (ADR-043).

## ADR-042: The browser asks before unsaved edits are left behind

- Status: Accepted
- Date: 2026-12-03
- Context: ADR-041 left out the browser's own warning, so a reload or a closed tab still discarded unsaved edits. The project owner asked for it.
- Decision: While the editor has unsaved changes, as defined in ADR-041, the playground cancels the `beforeunload` event (`hooks/use-leave-warning.ts`). The listener exists only then.
- Consequences: The browser decides on the wording, and may skip the question when the user has not touched the page. Moving between RestLab's pages keeps the editor and does not ask. React removes the listener while another RestLab page is shown, so a reload or a closed tab there still discards the edits.
- Alternatives considered: A listener in the root layout, which would cover the other pages too (it needs shared state outside the playground for a rare case); no warning, as before.

## ADR-043: Panels fill the window, with a compact request panel

- Status: Accepted
- Date: 2026-12-03
- Context: Request and response had different heights that changed with their content. In the request panel, five rows of controls came before the parameters, headers, and body, which started 254 px down at a window width of 1440 px. The project owner found it cluttered, and the New request button did not look like a button.
- Decision: From 1280 px, where the panels are side by side, all three fill the window below the header (`h-workspace` in `globals.css`, at least 34rem), and their content scrolls inside. Stacked, they keep their natural height. Save, New request, and what the editor holds move to the title strip, Send joins the URL, "Save as new" moves to a menu next to Save, and the strategy selector moves to a footer strip. The final URL appears only when it differs from the typed one. `Panel` got the slots for this.
- Consequences: The tabs start 56 px down. Send stays in view with any number of rows. The strip is short, so long names are cut off. The final URL line moves the tabs down a little when it appears. "Save as new" takes one more click. The dialog for it opens only after the menu has closed, so that focus can return to the menu button.
- Alternatives considered: Equal heights that follow the taller panel (both would still jump with every response); a tab for the strategy (a choice that decides whether a request can work should stay visible); always showing the final URL (it mostly repeated the URL).

## ADR-044: Import curl commands from bash and cmd, copy for bash

- Status: Accepted
- Date: 2026-12-04
- Context: M10. A `curl` command is text for a shell, so its quoting decides what it means. API documentation writes commands for bash. Browsers on Windows copy a request for bash or for cmd. curl has more than 250 options, and RestLab has a counterpart for a few of them.
- Decision: Import recognizes bash and cmd by itself. Copy writes for bash only. Every HTTP option is sorted into used, skipped, left out with a note, or refused (`API_INTEGRATION.md` §2.6). The rule: an option that only changes the connection may be left out, and one that changes the request may not. An unknown option is refused, because it is not clear whether the next word is its value. The parser is written in-house in `src/domain/request/curl/`. A cURL menu in the title strip holds both actions, and a command pasted into the URL field is imported too. Importing keeps the selected strategy (ADR-005), never sends, and its result counts as not saved (ADR-041).
- Consequences: No dependency. The option table follows curl 8.18, and a later option is refused until it is added. A copied command holds tokens as plain text, which the guide says. In a narrow pane the menu button has only its icon, and what the editor holds moves to its own row below 28rem instead of 24rem. Three differences between the copied command and RestLab remain:
  - With `--request`, curl keeps PUT, PATCH, or DELETE after a 303 redirect, and RestLab changes it to GET.
  - curl for Windows changes characters outside ASCII in a body, such as accented letters and emoji.
  - Git Bash rewrites a body that starts with `/` into a Windows path.
- Alternatives considered: Copying for cmd as well (its rules for `%`, quotes, and line breaks are fragile, and Git Bash comes with Git); PowerShell (versions 5.1 and 7 pass quotes to programs differently, so it would need two formats); importing whatever is understood and ignoring the rest (the request could be a different one without a word); a parser from npm (a dependency, while the choice of what to skip, leave out, or refuse would still be ours; none was evaluated).

## ADR-045: Search the response body with the Custom Highlight API

- Status: Accepted
- Date: 2026-12-04
- Context: M11. Search must work on formatted JSON, where a match can span several elements, and on a plain-text body of 5 MB. Wrapping each match in an element means splitting the JSON tokens again and rendering the body after every key press.
- Decision: `findMatches` in `src/domain/response/search.ts` finds plain text in the shown body, ignores case, and stops after 1,000 matches. The matches become ranges, which the CSS Custom Highlight API marks without touching the content. The find box floats over the top right corner of the body, as in a code editor, and opens from a button beside Copy. The search runs 150 ms after the last key press, and Enter does not wait. What is searched for survives another tab and the next response. A new response is searched again but does not scroll. Ctrl+F stays the browser's own search.
- Consequences: No dependency, and the content is not rendered again. Browsers without the API (Firefox before 140 and Safari before 17.2) get a frame around the current match only. Two measures keep large bodies quick, measured in headless Edge:
  - Text is rendered in pieces of at most 2,000 characters (`splitText`). Marking 1,000 matches in a JSON body of 4.4 MB on one line took 37 to 48 seconds as one piece of text, and takes about 0.03 seconds in pieces.
  - JSON with another number of tokens replaces the old content as a whole (`partCount` in `code-block.tsx`). React adds elements to one that is already on the page one at a time, so a 250 KB body after a small one took 12 to 17 seconds, with or without search. It now takes less than one.
- `next build` warns that `::highlight()` is not a known pseudo-element. The tool that optimizes the CSS does not know it yet. It keeps the rules, and they work.
- Alternatives considered: `<mark>` elements (the reasons above); selecting the current match as text in older browsers (may take the cursor out of the search field; not tested); taking over Ctrl+F (surprises people who search the whole page); regular expressions and a case option (no need shown yet).

## ADR-046: Download any body, with higher limits for PDF and ZIP

- Status: Accepted
- Date: 2026-12-04
- Context: M11. A body that RestLab cannot display was of no use, because its bytes were thrown away. PDF and ZIP files are often larger than 5 MB.
- Decision:
  - The bytes of every body without raw text are kept as base64 in `bodyBase64`, as images already were (ADR-024). Every body can be downloaded except an empty one.
  - The file is named `response` with an extension from the content type. `Content-Disposition` is ignored. The browser gets it as `application/octet-stream`.
  - Text is saved as received, not as formatted, and always as UTF-8.
  - Browser-direct, a response declared as PDF or ZIP may have 25 MB and take 30 seconds in all. Everything else, and everything through the proxy, keeps 5 MB and 15 seconds.
- Consequences: A server cannot choose the name or type of the file, and no browser opens one as a page of RestLab. Text in another charset is converted, so a declaration inside the file, such as in XML, may no longer be right. A binary reply from the proxy grows by a third. The server's declared type decides the limit, which is safe because only the user's own browser pays for a wrong one. A 25 MB file needs about 7 Mbit/s to arrive in 30 seconds.
- Alternatives considered: 25 MB through the proxy as well (an estimated 100 MB of memory for each call, with ten allowed at once); a higher limit for every type (a large text body would also have to be displayed); keeping the bytes of text too (twice the memory for a rare need); the server's file name (it could end in `.exe`).

## ADR-047: Request history in memory only

- Status: Accepted
- Date: 2026-12-04
- Context: OD-13, M12. Users want to find a request again that they sent but did not save. Requests can hold tokens and keys, and only templates that the user saves may be stored (ADR-026). The project owner decided that the history does not survive a reload.
- Decision: The history lives in the state of the playground, in `src/features/history/`. It holds the last 50 sent requests, newest first. An entry is the whole request, the time, and the status or failure code, but not the response. Every Send is an entry, also when it failed or was cancelled. Templates and history share the sidebar as two tabs. Loading an entry works like loading a template. An unchanged request from the history does not count as unsaved while its entry exists.
- An entry sent while an encrypted template is loaded remembers that template, also after edits, and when it is loaded and sent again. Locking or deleting the template removes these entries, because its content would stay readable otherwise. A request that is still running at that moment is not added.
- Consequences: No storage rule changes, and nothing is sent to the server. The history survives a visit to RestLab's other pages, as the editor does, and is separate in each browser tab. A request that was sent before it was saved as an encrypted template stays in the history until it is removed, and so does one whose content was typed or imported again after locking.
- Alternatives considered: IndexedDB, plain or encrypted (stores requests the user did not choose to save); `sessionStorage` (survives a reload, but is plain text and `AGENTS.md` rules it out); keeping responses (up to 25 MB each); one entry for equal requests in a row (hides that the outcome changed); a second panel below the templates (half the height for each).

## ADR-048: Authentication as one field of the request

- Status: Accepted
- Date: 2026-12-04
- Context: M13. Users had to write `Authorization` headers by hand, and encode basic credentials themselves. The request model is shared by the editor, templates, the history, cURL, and the proxy, so a new field reaches all of them.
- Decision:
  - The request has an `auth` field: none, bearer, basic, or API key. Each type holds only its own fields. `prepareRequest` turns it into a header or a query parameter (`API_INTEGRATION.md` §2.7).
  - A header or parameter that the user sets by hand wins, as with `Content-Type` and with `-H` in curl. The Auth tab says so.
  - Switching the type clears the fields, so a secret that is no longer visible is not saved or sent.
  - Secrets are masked, with a button to show them. The final URL masks an API key, and the history does not show it.
  - Templates without the field are read as having no authentication. A database migration could not open the encrypted ones.
  - The proxy does not send the API key header to another origin, as with `Authorization` and `Cookie`. It knows here that the header is a credential.
  - A `curl` import fills the Auth tab when that sends exactly the same `Authorization` value. Otherwise the header stays a row.
- Consequences: The proxy needs the field in every call, so a tab that was open before an update must be reloaded. Such a tab also drops the field when it saves a template. Browser-direct, an API key header follows a redirect to another origin, and the guide says so. Headers typed by hand stay visible, as before. React Hook Form gets the whole `auth` value as one controlled field, because it would keep the inputs of other types. With four tabs, the list of request tabs can need a second row on a phone.
- Alternatives considered: A button that writes a header row (nothing new in the model, but the credentials would be visible, and basic ones could not be edited); the setting wins over a header set by hand (a typed header would disappear without a word); sending both (two values in one `Authorization` header are invalid); keeping the fields of every type, as the body does (an unseen token would be saved with a template); a database version bump (changes plain templates only); digest, OAuth, and other logins (need several requests, or the user's consent on another site).

## ADR-049: Common headers in the Add header menu

- Status: Accepted
- Date: 2026-12-07
- Context: M16. Every header name is typed by hand, so common ones are misspelled or forgotten. The project owner asked for a list of headers to choose from, with a custom header still possible.
- Decision:
  - On the Headers tab, "Add header" opens a menu, built with the `dropdown-menu` that is already installed. Its first item, "Custom header", adds an empty row with focus on the name, as the button does today.
  - Below it, common headers, each with a short description: `Accept`, `Accept-Language`, `Content-Type`, `Cache-Control`, `If-None-Match`, and `If-Modified-Since`. Choosing one adds an enabled row with the name filled in. Where there is a usual value (`Accept: application/json`, `Content-Type: application/json`, `Cache-Control: no-cache`), it is filled in and selected, so typing replaces it. Otherwise the value stays empty, with an example as its placeholder. Focus moves to the value.
  - The list is data in `features/playground`. It holds no header that the browser refuses or that the proxy drops (one list each, shared with the warnings), and a test checks this.
  - `Authorization` is not in the list. A last item, "Authorization: use the Auth tab", opens the Auth tab.
  - A name that is already in a row is still offered, because a header may repeat.
  - The Params tab keeps its plain "Add parameter" button.
- Consequences: A custom header takes one more key press: Enter opens the menu, and Enter again chooses "Custom header". The tests that add a header row change with the button. The `Content-Type` item replaces the type derived from the body, as any header set by hand does, and its description says so.
- Alternatives considered: A `<datalist>` on the name field (looks different in each browser, ignores the dark theme, and has no room for descriptions); a combobox (needs new packages for the popover and the filtering); a second button for common headers beside Add header (two buttons for nearly the same thing); including `Authorization` (two places for one credential, which ADR-048 settled).

## ADR-050: A template needs a URL

- Status: Accepted
- Date: 2026-12-07
- Context: M16. Save stores whatever the editor holds (ADR-026), so a template can be completely empty, and nothing says that it is useless.
- Decision:
  - Save, Save as new, and the update of a loaded template are refused while the URL is blank or holds only spaces. Nothing else is checked: a URL that Send would refuse, or invalid JSON, still saves, so unfinished work can be kept as ADR-026 intended.
  - A refused save works like a refused Send: "Enter a URL to save the template." appears under the URL field, focus moves there, and a hidden live region says "Template not saved." with that message. The save dialog does not open. The message goes away when a URL is typed.
  - The rule is a function in `domain/templates`. The save actions use it, and the template store refuses such a request too, so no other path can save one.
  - Reading is unchanged. A template saved earlier without a URL still loads, and can be renamed or deleted. Saving it again needs a URL.
- Consequences: Amends ADR-026. The Save button stays enabled, because a disabled button cannot say why it does nothing.
- Alternatives considered: Disabling Save without a URL (no explanation, and the button cannot be focused); requiring a URL that passes Send's checks (unfinished work could not be saved); a warning that still saves (empty templates would still be created).
- Note (2026-12-15): The refusal behind the save actions is in `useTemplates` (`create` and `update`, error code `URL_REQUIRED`), not in the IndexedDB store. The store sees an encrypted request only as ciphertext, and a rename goes through its update too, which must still work for an old template without a URL. Every request from the editor is stored through `useTemplates`, so no other path can save one.

## ADR-051: Clear the response after a question

- Status: Accepted
- Date: 2026-12-07
- Context: M16. Once a request has run, the response panel never returns to its empty state, which also holds the sample requests and the link to the guide. The project owner asked for a way to clear it, with a confirmation.
- Decision:
  - A "Clear" button with a Lucide icon sits in the title strip of the response panel while it shows a response or a failure. It is disabled while a request runs, which can be cancelled instead.
  - It asks "Clear the response?", saying that the response is not kept anywhere, so the request has to be sent again to see it. The answers are "Keep it" and "Clear". Escape keeps it.
  - Clear returns the execution state to idle (`SYSTEM_DESIGN.md` §4). The panel shows the empty state again, with the sample requests, and "Response cleared." is announced. Focus moves to the first sample request, because the button is gone. The find box closes.
  - The editor and the history are not changed. History entries hold no response (ADR-047).
- Consequences: One more transition in the execution state, only from a completed request. The previous response that ADR-041 keeps while sending is gone after a Clear, as intended.
- Alternatives considered: Clearing without a question (a response cannot be brought back, and the project owner asked for one); clearing the response with New request (a user may want to compare a new request with the last response); also clearing the history (it has its own Clear button).

## ADR-052: A guide in two parts, with cited sources

- Status: Accepted
- Date: 2026-12-07
- Context: M17. The guide explains how to use RestLab, but not the concepts it is built on: HTTP, URLs, methods, status codes, headers, JSON, REST, authentication, CORS, redirects, caching, and cURL. People learning about APIs need these, with references they can trust.
- Decision:
  - `/guide` becomes a hub with two groups: "Using RestLab", the five topics that exist today, and "Concepts", one page per concept. Each group has a short introduction and its topics as cards.
  - Every topic stays at `/guide/<topic>`, so existing links keep working. Slugs are unique across both groups.
  - The Concepts topics, in reading order: How HTTP works; URLs and query strings; HTTP methods; Status codes; Headers; JSON and media types; REST; Authentication; CORS and the same-origin policy; Redirects and caching; cURL.
  - A topic page has the list of topics beside it on wide screens, grouped as on the hub, and a list of its own sections at the top. Previous and next links stay within the group.
  - A concept page has an "In RestLab" section that ties the concept to the feature, with a "Try it" link to a directory sample where one fits, and ends with "Sources".
  - Sources are primary documents first: IETF RFCs at rfc-editor.org, WHATWG standards, IANA registries, Fielding's dissertation for REST, and the curl documentation. MDN follows as a companion that is easier to read. Each source has a title, its publisher, a URL, and the date it was last checked. Sources are data in `features/guide`. A test checks that every concept has at least one primary source, and that every link uses HTTPS.
  - The pages explain concepts in RestLab's own words and do not copy text from the sources. Where a concept page and a how-to page meet, as with CORS, each links to the other instead of repeating it.
  - The content stays plain TSX in Server Components, without MDX and without client JavaScript.
- Consequences: Much more text to keep correct. The standards change rarely, but the "In RestLab" sections change with the product. Every source link is checked by hand, like the directory, before a release (`TESTING_STRATEGY.md` §7).
- Alternatives considered: A separate `/learn` section in the header (a fourth item crowds the header on phones); links to MDN without pages of our own (no connection to RestLab, and readers leave the app); MDX (a new dependency for content that works as TSX); one long page per group (hard to link to one concept).
- Note (2026-12-23): The structure is built. A group is hidden while it has no topics, so "Concepts" appears with the first batch of its pages. The sections of a page are listed as data next to its content, and a test compares them with the headings. The `id` of a heading is part of a public link, so it is not changed without a reason.
- Note (2026-12-24): With 16 topics, the list would push the article far down on phones. Below 1024 px it is a native `<details>` that starts folded up. The list is rendered twice, once for each width, and CSS shows one, because a `<details>` that is open on wide screens only needs client JavaScript.

## ADR-053: Directory filters and leaner entries

- Status: Accepted
- Date: 2026-12-07
- Context: M18. The category links on `/apis` only jump down the page, and the search is the only filter. Two rows of every entry say the same thing for all 81 entries: "Browser-direct: Yes", and the date they were all checked.
- Decision:
  - Below the introduction, a filter bar holds the search field, a toggle chip for each category, and a "No key needed" chip. Category chips filter instead of jumping. Any number can be on, and none means all. Each chip shows how many entries match the search and the other filters. The chips are toggle buttons with `aria-pressed`.
  - The status line stays the only live region. It gives the count and names the filters that are on. "Clear filters" appears when any filter or search is set, and in the empty result.
  - The bar stays in view below the header while scrolling, from 640 px, where the header does too. Below that it scrolls away.
  - Entries stay grouped under their category headings. An entry shows its name, the sample's method as a badge with its path, the description, the base URL, a "Key optional" badge only where a key is optional, then "Try it" and the documentation link.
  - The introduction says that every entry works browser-direct and when the entries were checked. An entry shows its own check date only when it differs. The data keeps `browserDirect`, and a test checks that it is true for every entry, because the page says so.
  - Filters are not kept in the URL, as the search is not (ADR-028 note).
- Consequences: The page still has one Client Component and stays prerendered with the full list. FR-09 changes: the page states browser-direct support for all entries at once.
- Alternatives considered: Filters in the URL (could be shared, but need `useSearchParams`, a Suspense boundary, and an address update on each change); a table (wraps badly on phones); a category select (one at a time, and the choices are hidden).
- Note (2026-12-24): Built, with these details:
  - The bar is 163 to 243 px high where it can stick. So that it does not cover much of a low window, it sticks only from 720 px of height, or from 576 px where the window is at least 1024 px wide.
  - The status line stands below the bar, at the start of the results, so its text never changes the height of the bar. It separates filters with semicolons, because some category names contain commas.
  - A focused link stops below the bar, through a scroll margin on the links. A larger scroll padding on the page would also apply to the search field inside the bar.
  - A filter that changes further down the page returns to the start of the results.
  - The count on a category chip ignores the other category chips, because another category adds its entries. Chips with a count of 0 stay, so the row does not move and focus is not lost.
  - "No key needed" leaves out the APIs with an optional key, although their samples work without one.
  - The path of a sample is shown from the host, not from the base URL, because many base URLs contain a path.

## ADR-054: A site footer and three information pages

- Status: Accepted
- Date: 2026-12-07
- Context: M19. Some questions have no page yet: what RestLab stores, why a request fails, and how to run RestLab with the proxy. The header keeps three links so it fits on phones, so the project owner suggested a footer for further pages.
- Decision:
  - A footer on every page, rendered by the root layout, within `max-w-page`. It holds the RestLab name with a one-line description, the links Guide, Public APIs, FAQ, Privacy, and Run RestLab yourself, and a GitHub link that opens in a new tab. Later pages go into the footer, not the header.
  - On the playground the footer sits below the panels, so the panels still fill the window from 1280 px (ADR-043), and the footer is reached by scrolling.
  - `/privacy`: what RestLab stores and where. Saved templates are kept in IndexedDB, plain or encrypted as the user chose; the theme is a cookie; the history and the editor are kept in memory only. Nothing is sent to RestLab's server except calls to the proxy, which passes them on, stores nothing, and logs the host but no header values or bodies. The public site has no proxy (ADR-039). There is no analytics or tracking. The APIs a user calls receive what the user sends.
  - `/faq`: questions grouped by theme, each a heading with a short answer and a link to the guide topic: failures from CORS, timeouts, and size limits; blocked destinations; an HTTPS page calling an `http` URL; a forgotten passphrase; where templates are kept; why the history is gone after a reload; and the keyboard shortcuts. A list of the questions comes first. Nothing is collapsed, so the browser's find-in-page reaches every answer.
  - `/run-it-yourself`: why the public site has no proxy, then the steps from the install guide in `README.md`. The two are kept the same. Links that point to the install guide on GitHub today point to this page instead.
  - The pages are Server Components, prerendered, with content as plain TSX in `features/guide`, like the guide.
- Consequences: The header does not change. The privacy page must change whenever what RestLab stores changes, and the `AGENTS.md` storage rule says what that is. The install steps exist in two places.
- Alternatives considered: More links in the header (does not fit on phones); one long About page (hard to link to one answer); the README only, for installing (leaves the app for GitHub); an About page now (can be added to the footer later).
- Note (2026-12-24): Built, with these details:
  - The privacy page also says that the host of the site receives page visits, with the IP address and the theme cookie. The decision above does not mention it, and "nothing is sent" would not be accurate.
  - The privacy and FAQ pages say whether this build has the proxy.
  - The FAQ says that `https` pages cannot call `http` addresses, that `http://localhost` is an exception, and that some browsers ask before a public site may reach the local network. This follows MDN ("Mixed content", "Secure contexts") and the Chrome blog ("Local Network Access"), read on 2026-12-24.
  - A test compares the commands on the install page with those in `README.md`.
  - The body is a column at least as high as the window, so the footer is at the bottom on short pages.

## 5. Open Decisions Register

This is the only list of open decisions. Other documents link here.

No decision is open.

Dropped: OD-14 (where environment variables are kept) on 2026-12-04, together with M14.

Resolved: OD-13 (request history) by ADR-047 on 2026-12-04; OD-9 (deployment target and rate limiting) by ADR-037 and OD-11 (coverage and accessibility checks) by ADR-038 on 2026-12-03; OD-8 (theme implementation) by ADR-033 on 2026-12-02; OD-3 (limit values), OD-4 (proxy request limits), and OD-5 (proxy content-type and origin checks) by ADR-031 on 2026-12-02; OD-2 (DNS rebinding transport) by ADR-030 on 2026-11-28; OD-12 ("Try it" hand-off) by ADR-029 on 2026-11-28; OD-1 (envelope and result field names) by the ADR-009 note on 2026-11-26; OD-10 (continuous integration) by ADR-022 on 2026-11-25; OD-6 (display threshold) by ADR-023 and OD-7 (binary display) by ADR-024 on 2026-11-27.
