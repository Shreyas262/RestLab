# Architecture

**Status:** Accepted · **Last reviewed:** 2026-12-07
**Depends on:** `SYSTEM_DESIGN.md` (logical design), `TECH_STACK.md`, `REQUIREMENTS.md`, `UI_UX_GUIDELINES.md`

## 1. Purpose

This document translates the logical design in `SYSTEM_DESIGN.md` into application structure: folders, module boundaries, dependency rules, runtime boundaries (server vs client), and the contracts between modules.

It does not repeat product requirements or the logical design. Decisions that need justification are recorded in `DECISIONS.md` and referenced here by ADR number.

## 2. Current Repository State

Verified against the repository on 2026-12-03. Re-verify before relying on it; `PROGRESS.md` is the living status.

| Item                 | State                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Root `layout.tsx` (`<html>`, `<body>`, metadata, Geist fonts, theme script, site header), `page.tsx` rendering the playground, `apis/page.tsx` rendering the public API directory, `guide/page.tsx` (hub) and `guide/[topic]/page.tsx` (topic pages, `generateStaticParams`), `not-found.tsx` (404 page), `api/execute/route.ts` (proxy endpoint), `globals.css` with Tailwind and the shadcn theme                                                                                                                         |
| Other `src/` folders | `components/`, `lib/`, `features/`, `domain/`, `execution/`, `server/`, and `test/`, as listed in §5 and described in §6                                                                                                                                                                                                                                                                                                                                                                                                    |
| `next.config.ts`     | `reactCompiler: true`, `cacheComponents: true`, `partialPrefetching: true`, the build-time proxy switch (ADR-039), and security headers on every path (ADR-035)                                                                                                                                                                                                                                                                                                                                                             |
| `tsconfig.json`      | `strict: true`. Path alias `@/*` maps to `./src/*`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Runtime dependencies | `next` 16.4.6, `react` / `react-dom` 19.3.0, `react-hook-form` 7.92.0, `zod` 4.6.7, `@hookform/resolvers` 7.0.9; from `shadcn init`: `radix-ui`, `cn`, `class-variance-authority`, `lucide-react`, `tw-animate-css`, `shadcn`                                                                                                                                                                                                                                                                                               |
| Dev dependencies     | `tailwindcss` and `@tailwindcss/postcss` 4.3.3, `postcss` 8.5, `prettier` 3.10.1, `eslint-config-prettier` 10.1.8, `typescript` 5.9, `eslint` 9, `eslint-config-next` 16.4.6, `babel-plugin-react-compiler` 1.0.0, `vitest` 5.1.1, `@vitejs/plugin-react` 6.3.0, `@rolldown/plugin-babel` 0.3.2, `@babel/core` 7.29.13, `jsdom` 31.0.1, `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2, `@testing-library/user-event` 14.6.13, `fake-indexeddb` 6.2.8, `axe-core` 4.14.1, `@types/node` 22, `@types/react*` |
| Scripts              | `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `format:check`, `test`, `test:watch`                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Checks               | `lint` (including import-direction rules), `typecheck`, `format:check`, `test`, and `build` pass                                                                                                                                                                                                                                                                                                                                                                                                                            |

## 3. Architectural Principles

Inherited from `SYSTEM_DESIGN.md` §10 and `TECH_STACK.md` §2, stated here as enforceable structure rules:

1. `src/app/` is for routing only. Application code lives in shared folders beside it under `src/`.
2. Domain code is plain TypeScript. It imports no React, no Next.js, and no browser or Node-specific globals beyond what Fetch provides in both runtimes.
3. Both execution strategies produce the same result type. UI code never knows which strategy ran, except to display it.
4. Server-only code never reaches the client bundle.
5. Components render state; they do not make execution or normalization decisions.

## 4. Layers and Dependency Direction

```mermaid
flowchart TD
    APP["app/ — routes, layout, Route Handler"]
    FEAT["features/ — playground, templates, and guide UI and hooks"]
    UIK["components/ — shadcn primitives and the panel"]
    LIB["lib/ — small shared helpers (for example cn)"]
    DOM["domain/ — request, response, errors, validation, templates"]
    EXE["execution/ — executors, result and envelope contracts"]
    SRV["server/ — proxy guard and upstream transport (server only)"]

    APP --> FEAT
    APP --> SRV
    APP --> DOM
    APP --> UIK
    APP --> LIB
    FEAT --> UIK
    FEAT --> LIB
    FEAT --> EXE
    FEAT --> DOM
    UIK --> LIB
    EXE --> DOM
    SRV --> DOM
    SRV --> EXE
```

Rules:

- Arrows are the only permitted import directions.
- `domain/` and `lib/` import nothing from the other layers.
- `features/`, `components/`, and `execution/` never import from `server/`.
- `app/api/**/route.ts` stays thin: parse input, call into `server/` and `domain/`, return a response.
- Enforcement: ESLint `no-restricted-imports` rules per folder in `eslint.config.mjs`, plus `import "server-only"` in every `server/` entry module (ADR-013, ADR-021).

## 5. Folder Structure

Paths are relative to `src/`. This lists folders and the files that mark a boundary, not every file.

```
app/
  layout.tsx                # Server Component; html, body, theme script
  page.tsx                  # Server Component; renders the playground
  apis/page.tsx             # Server Component; the public API directory (ADR-028)
  guide/page.tsx            # Server Component; guide hub (ADR-028, ADR-052)
  guide/[topic]/page.tsx    # Server Component; one guide topic, prerendered with generateStaticParams
  privacy/page.tsx          # planned (M19): Server Component; what RestLab stores (ADR-054)
  faq/page.tsx              # planned (M19): Server Component; questions and troubleshooting
  run-it-yourself/page.tsx  # planned (M19): Server Component; running RestLab with the proxy
  not-found.tsx             # Server Component; 404 page in the chosen theme
  globals.css
  api/execute/route.ts      # Route Handler: proxy entry point (POST only)

components/panel.tsx        # titled container for templates, request, and response (ADR-040)
components/ui/              # shadcn/ui primitives (generated by the shadcn CLI)

lib/                        # small helpers shared by UI code (utils.ts re-exports cn from the `cn` package; use-return-focus.ts for dialogs)

features/
  playground/
    components/             # request editor, response inspector, tabs, layout
    hooks/                  # execution state, the question before edits are replaced, the leave warning
    playground.tsx          # Client Component boundary
  templates/                # IndexedDB store, Web Crypto encryption, saved-templates UI
  history/                  # the list of sent requests, in memory only (ADR-047)
  guide/                    # guide content, the public API directory data, the site header, and (planned, M19) the footer and information pages
  theme/                    # theme script, theme menu, and preference cookie

domain/
  request/                  # request model, Zod schemas, URL building, validation
    curl/                   # reading and writing curl commands (ADR-044)
  response/                 # normalized response model, decoding, parsing, classification
  errors/                   # outcome categories and failure codes
  templates/                # saved-template model, schemas, and error codes

execution/
  contract                  # executor interface, ExecutionResult, proxy envelope types
  browser-executor          # browser-direct strategy
  proxy-executor            # calls the Route Handler, maps the envelope
  execute-request           # picks the executor of the chosen strategy
  limits                    # timeouts and response size limits (OD-3, ADR-046)
  proxy-availability        # whether this build has the proxy (ADR-039)

server/
  proxy/                    # SSRF guard, upstream transport, timeout, size limit, header policy

test/                       # shared fixtures and test helpers
```

The boundaries above are what matter. Tests sit next to the code they cover (`TESTING_STRATEGY.md` §6).

## 6. Module Responsibilities

### 6.1 `domain/request`

Holds the single request model (URL, method, parameter rows, authentication, header rows, body, execution strategy) and its Zod schemas. The schemas are the shared source of truth: the form uses them through `@hookform/resolvers`, and the Route Handler re-validates incoming requests with the same schemas. Client-side validation is a convenience; server-side validation is the control (ADR-006). Also owns building the final URL from the base URL and enabled parameter rows (`API_INTEGRATION.md` §2.1), and checking and formatting a JSON body (`json-body.ts`), which keeps every value as typed.

`auth.ts` holds the rules for authentication: validation, the header or parameter it stands for, and whether one set by hand takes its place (ADR-048). `prepareRequest` applies it, so executors and cURL export need no code for it.

`curl/` turns a `curl` command into a request and back (ADR-044, `API_INTEGRATION.md` §2.6). `shell-words.ts` splits the text as bash or cmd would, `options.ts` is the table of options, `import-curl.ts` applies them, and `export-curl.ts` writes a command from a prepared request. An import returns the request without a strategy, with notes for the user, or a message.

### 6.2 `domain/response`

Holds the normalized response model and body handling:

- Raw body preserved as text when the content is textual.
- Parsed body derived separately, only when the content type and content allow it.
- Content-type classification (JSON, text, image, binary, empty) that drives the Body tab.
- Parse failures return the raw body plus a processing error. They never discard metadata.
- The bytes of a body without raw text, kept as base64, and the file a body is saved as (`body-file.ts`, ADR-046).
- Search in the shown text (`search.ts`), and the pieces that long text is rendered in (`display.ts`) (ADR-045).

### 6.3 `domain/errors`

Four outcome categories, kept as distinct types: validation, execution, response-processing, and HTTP error response (ADR-008). HTTP error responses are not errors at the type level: they are normal responses with an error status. Also holds the failure codes shared by both executors (`API_INTEGRATION.md` §5).

### 6.4 `execution/`

Defines one executor contract: given a validated request and an abort signal, return an `ExecutionResult`.

`ExecutionResult` is one of:

- **Response** (`kind: "response"`, `response`): a normalized response, including HTTP 4xx/5xx, optionally carrying a processing error.
- **Failure** (`kind: "failure"`, `failure`, `strategy`): an execution error (network, timeout, cancelled, response too large, proxy failure) with a failure code and no HTTP response. `strategy` records which executor ran, since there is no response to carry it.

An executor never rejects: every outcome resolves to an `ExecutionResult`. It receives the validated `RequestConfig`, so the proxy executor can send it for server-side re-validation.

The proxy executor (`proxy-executor.ts`) checks every reply against `proxyEnvelopeSchema` and derives `parsedBody` from `rawBody`, so its result has the same fields as the browser executor's.

Validation errors occur before an executor is called and never produce an `ExecutionResult`.

Both executors use the same normalization function, `normalizeResponse` in `domain/response`, so the response model is identical regardless of strategy. `executeRequest` (`execute-request.ts`) picks the executor from the request's `strategy`, which is the user's explicit choice. There is no fallback logic anywhere in this layer (ADR-005).

The proxy envelope types live in `execution/contract`, because both `server/` (producer) and `execution/proxy-executor` (consumer) depend on them and both may import `execution/`.

### 6.5 `server/proxy`

Contains all SSRF and resource controls from `API_INTEGRATION.md` §6. Isolated so it can be reviewed and tested on its own, and so it cannot be imported by client code. The upstream transport (the code that opens the connection) is passed in as a dependency so tests can replace it and DNS (`TESTING_STRATEGY.md` §4.3). The real transport uses `node:http`/`node:https` with a validating `lookup`, and decodes `gzip`, `deflate` (with or without its zlib header), and `br` with `node:zlib` (ADR-030).

- `handleExecute` (`handle-execute.ts`) is all the Route Handler calls. It runs the next two functions, turns the outcome into an HTTP reply, and logs one line through `log.ts`. It lives here rather than in the route because `app/` may not import `execution/`, where the envelope is defined.
- `readIncomingRequest` (`incoming.ts`) runs the checks on the call to the proxy and returns the validated request or a failure with its HTTP status.
- The rate limiter (`rate-limit.ts`) then counts the call against one in-memory limit for all visitors (ADR-037).
- `executeProxy` (`execute-proxy.ts`) runs a validated request and returns a `ProxyEnvelope`. It never rejects.
- `followRedirects` checks every destination before it is requested (`destination.ts`, `address-policy.ts`) and sends each hop through the injected transport. `executeProxy` tells it the name of an API key header, which does not go to another origin (ADR-048).
- `transport.ts` sends one hop. It checks every resolved address through `validating-lookup.ts`, but an IP literal skips DNS, so it must only be called after the destination check.
- Modules signal a problem by throwing `ProxyFailureError`, which carries only a failure code, so internal details cannot reach a message.
- Limits that only the proxy uses are in `limits.ts` (ADR-031).
- The list of headers the proxy drops is in `domain/request/proxy-headers.ts`, because the editor warns about the same headers.

### 6.6 `features/playground`

UI only. Consumes domain types and the executor contract. Owns the execution state machine (`hooks/use-execution.ts`) and layout. `response-view.ts` holds the pure helpers that decide how a response is shown, so the inspector in `components/response/` only renders. `playground.tsx` knows where the editor's content came from (a new request, a template, or a sample), and every replacement goes through its `confirmReplace`. `hooks/use-replace-confirmation.ts` answers only when the dialog is gone and has returned focus, so the unlock dialog can follow it. `hooks/use-leave-warning.ts` lets the browser ask while there are unsaved edits (ADR-042). The request and the response are each a `Panel` from `components/panel.tsx`, with slots for the title strip and a footer; from 1280 px all panels fill the window and scroll inside (ADR-043). `hooks/use-body-search.ts` runs the search in the Body tab, and `search-marks.ts` marks and scrolls to matches. The inspector holds what is searched for, so it survives another tab. `save-file.ts` hands a file to the browser. `first-error-tab.ts` finds the tab to open after a refused Send or copy. `components/auth-tab.tsx` controls the whole `auth` value as one form field, so switching the type leaves nothing behind (ADR-048). `header-warnings.ts` explains which headers a strategy drops, for the Headers and Auth tabs. `components/curl-menu.tsx`, `import-curl-dialog.tsx`, and `import-notes.tsx` are the interface for `curl` commands; the playground loads an import the same way as a template or a sample. `components/split-pane.tsx` puts the editor and the response side by side with a draggable divider from 1280 px and stacks them below that, with CSS only, so neither loses state when the window changes (ADR-034).

### 6.7 `domain/templates` and `features/templates`

`domain/templates` holds the stored-template schemas, name and passphrase rules, the limit of 50 templates, and the template error codes with user-safe messages. It is plain TypeScript like the rest of `domain/`.

`features/templates` holds everything that needs browser APIs (ADR-026, ADR-027):

- `template-store.ts` opens the IndexedDB database and validates every record it reads. It never throws: each operation resolves to a result with a value or a template error code. Its limit and name checks run in the same transaction as the write.
- `template-crypto.ts` derives keys with PBKDF2 and encrypts and decrypts requests with AES-GCM through Web Crypto.
- `hooks/use-templates.ts` opens the store after mount, holds the list and the keys of unlocked templates in state, and re-reads the list after every write. It refuses to create or update a template whose URL is blank, before encrypting, so the rule holds for every save path (ADR-050). Its services (store opener, PBKDF2 iteration count) are injectable, like the executor.
- `components/` renders the panel, the Save actions, and the dialogs. The playground owns the form: loading a template resets the form to its request, so React Hook Form's `isDirty` drives the "Modified" marker, and saving makes the saved request the form's baseline. The request is copied when the save starts. Edits made while it runs stay and count as modified, and if the editor got other content meanwhile, the finished save does not touch it. Every reset passes `keepFieldsRef`, because with React Compiler the inputs do not register again after a plain reset (ADR-032).

`features/history` keeps the sent requests. `history.ts` holds the rules as pure functions: the limit, the order, and what locking an encrypted template removes. `use-history.ts` holds the list in state, and `components/history-list.tsx` renders it. The playground adds an entry when `useExecution` reports an outcome, and notes the encrypted template the request came from. `components/side-panel.tsx` in the playground puts templates and history behind two tabs.

### 6.8 `features/guide`

The guide content and the public API directory data, rendered by Server Components under `app/` (ADR-028). Directory samples are `RequestConfig` data and are tested against `requestSchema`.

- `public-apis.ts` holds the directory: categories, entries, `findPublicApi`, and `sampleHref`, which builds the `/?sample=<id>` link (ADR-029).
- `components/public-api-directory.tsx` renders the directory heading and introduction on the server. `public-api-search.tsx` is a Client Component with the search field, the category links, and the entries (`public-api-entry.tsx`); it filters with `searchPublicApis` from `search-public-apis.ts`, and with an empty query renders the full list, so the prerendered page is complete. `components/site-header.tsx` renders the header on every page; its `nav-link.tsx` is a Client Component because marking the current page needs `usePathname`. These two are the only Client Components in `features/guide` (ADR-028 note). The header also renders the theme menu from `features/theme`.
- `repository.ts` holds the address of the GitHub repository and of the install guide.
- `guide-topics.ts` lists the topics in reading order in two groups, "Using RestLab" and "Concepts" (ADR-052); a group without topics is not shown. `content/` holds each topic as plain TSX (no MDX dependency), together with the list of its sections: the `id` and text of every `h2`, which a test compares with the page. `components/guide-article.tsx` renders a topic with the grouped topic list (`guide-topic-list.tsx`), the list of sections, and previous and next links within the group, and `guide-index.tsx` the hub. `guide-sources.ts` holds the sources of each concept as data (title, publisher, URL, date checked), and `guide-sources-list.tsx` renders them at the end of a page that has any. `app/guide/[topic]/page.tsx` prerenders every topic and calls `notFound()` for an unknown one.
- `features/playground/common-headers.ts` holds the headers of the Add header menu (ADR-049), which `components/headers-tab.tsx` turns into menu sections. `key-value-rows.tsx` renders them with `add-row-menu.tsx` in place of its Add button.
- The concept pages live in `content/concepts/` (ADR-052). Eight are there, up to Authentication. CORS and the same-origin policy, Redirects and caching, and cURL are planned (M17).
- Planned (M18, ADR-053): `public-api-search.tsx` gets the filter bar with category and key chips, and filtering stays a pure function in `search-public-apis.ts`. The directory stays one Client Component, prerendered with the full list.
- Planned (M19, ADR-054): `components/site-footer.tsx` renders the footer on every page from the root layout, as a Server Component. The FAQ, privacy, and install pages are plain TSX in `content/pages/`. `repository.ts` keeps the GitHub address, and links to the install guide point to `/run-it-yourself`.
- `features/playground/sample-loader.tsx` reads the `sample` parameter inside a Suspense boundary and loads the sample through the same path as a template, then removes the parameter (ADR-029).

### 6.9 `features/theme`

The theme and its preference cookie (ADR-018, ADR-033). It stores nothing else.

- `theme.ts` holds the constant script the root layout puts in `<head>`, and the functions that read, store, and apply the preference. The script and `applyTheme` must keep doing the same thing.
- `theme-menu.tsx` is a Client Component in the site header. It stores and applies a choice, and follows the operating system setting while System is selected.

### 6.10 `lib` and `test`

- `lib/use-return-focus.ts` returns focus to the control that opened a dialog. Both dialog components in `components/ui/` use it, because Radix does this only for dialogs with a trigger.
- `test/` holds fixtures and stand-ins for the boundaries tests replace: the executor (`fake-executor.ts`), template storage (`template-services.ts`), an upstream API (`upstream-server.ts`), the router (`next-navigation.ts`), `matchMedia` (`system-theme.ts`), and `server-only`. `axe.ts` runs the accessibility checks (ADR-038), and `compiler-probe.tsx` shows that React Compiler runs in component tests (ADR-032).

## 7. Server and Client Boundary

- `app/page.tsx` and `layout.tsx` are Server Components.
- The playground is a Client Component, because nearly everything in it is interactive (forms, tabs, resizable panels, execution state). Keep the `"use client"` boundary at the playground root. Static page chrome stays on the server.
- Guide and directory pages are Server Components. The guide has no client JavaScript of its own; the directory has one Client Component for its search, prerendered with the full list (ADR-028 note).
- IndexedDB and Web Crypto are used only in Client Components and their helpers, never during server rendering.
- The Route Handler is the only server execution path. It exports `POST` only, since the request configuration travels in the body.
- The Route Handler runs on the Node.js runtime. This is the default, and Cache Components does not support a `runtime` export, so the route has none. The proxy needs `node:dns` and control over the connection, which the Edge runtime does not provide.
- `server/` modules start with `import "server-only"`, so an accidental client import fails at build time (ADR-013).
- Caching: Route Handlers are not cached by default, and non-`GET` handlers are never cached (Next.js Route Handlers docs, 16.4). With Cache Components enabled (ADR-016), `GET` handlers follow the page model; RestLab exposes no `GET` handler. The upstream request still opts out of caching explicitly (`API_INTEGRATION.md` §2.5).

## 8. Execution Flows

### 8.1 Browser-direct

1. Form values are validated against the request schema.
2. The browser executor builds a Fetch call (final URL, headers, body, abort signal, `cache: "no-store"`).
3. The body is read once as bytes with a size limit, timing is captured, and the result is normalized.
4. Network-level failures, timeouts, and cancellation become Failure results. Any received response, regardless of status, becomes a Response result.

**Known limits.** CORS blocks many APIs, and browsers expose only CORS-safelisted response headers unless the server lists more in `Access-Control-Expose-Headers`. `Set-Cookie` is never visible. The UI shows these limits as a note, not as missing data.

### 8.2 Backend proxy

1. The browser posts the validated request to the Route Handler.
2. The handler checks the request origin and content type, re-validates with the shared schema, then runs the proxy guard.
3. The server performs the upstream request to the validated address, with a timeout, a size limit, and manual redirect handling.
4. The server normalizes the response with the shared function and returns it inside a proxy envelope.

**Envelope rule.** The transport status of the proxy call and the upstream HTTP status are different things. An upstream 404 arrives as a successful proxy call carrying a normalized response with status 404. Proxy-level problems use a separate failure shape. The proxy executor maps both into the same `ExecutionResult` (ADR-009, `API_INTEGRATION.md` §6.2).

## 9. State Management

- **Request configuration:** React Hook Form, validated by Zod. Parameter and header rows use field arrays.
- **Execution state:** a small state machine owned by one hook: idle, executing, completed (holding an `ExecutionResult`) (ADR-010). While executing and after Cancel it also holds the last response as `previous` (ADR-041). `clear` returns a completed state to idle, marked `cleared`, and does nothing while a request runs (ADR-051).
- **Duplicate-submission control:** while executing, the Send button becomes Cancel, and the hook ignores any further Send until the current execution settles. Each execution holds its own `AbortController`; Cancel aborts it, and so does leaving the page. Next.js hides a page instead of unmounting it and keeps its state, so leaving also settles the state as cancelled. A result from an aborted execution never updates state.
- **Theme:** the `dark` class on `<html>`, set before the first paint by a script in `<head>` and later by the theme menu, which also writes the preference cookie (ADR-033).
- **Context:** only if the request editor and response inspector genuinely need shared state that props cannot reasonably carry. Do not introduce it up front.
- **History:** the last 50 sent requests, in the state of the playground. It survives RestLab's other pages, as the editor does, and not a reload (ADR-047).
- **Persistence:** saved templates only, in IndexedDB through `features/templates` (ADR-026). The editor's current request is not stored.

## 10. Response Rendering

- Render response content as text. Never use `dangerouslySetInnerHTML` with response content, including HTML responses.
- JSON highlighting is an in-house tokenizer that emits React text nodes inside styled spans (ADR-015). No highlighting library and no lazy loading.
- Large bodies: above the display threshold, skip formatting and highlighting and show plain text (256 KB, ADR-023). JSON is formatted from the raw text, not the parsed value (ADR-025).
- Long text is rendered in pieces, and large JSON is replaced as a whole. Both matter for speed (ADR-045).
- Images: raster image bodies are shown in an `<img>` through an object URL built from the base64 bytes, never as HTML (ADR-024).
- Rendering code reads the normalized response and does no parsing of its own.

## 11. Error Handling Architecture

| Category            | Origin                                | Result shape                   | Body/metadata kept         |
| ------------------- | ------------------------------------- | ------------------------------ | -------------------------- |
| Validation          | Before execution                      | No `ExecutionResult`           | n/a                        |
| Execution           | Network, timeout, cancel, size, proxy | Failure with a failure code    | None available             |
| HTTP error          | Upstream status 4xx/5xx               | Response                       | Yes                        |
| Response-processing | After receipt                         | Response plus processing error | Raw body and metadata kept |

Error messages shown to users must not expose internal details (stack traces, internal hostnames, resolved IPs from blocked destinations).

## 12. Testing Boundaries

Detailed in `TESTING_STRATEGY.md` §4. The structure supports it directly:

- `domain/` and `execution/contract`: pure unit tests (Vitest, Node environment), no React.
- `server/proxy`: unit tests with a fake DNS resolver and a fake upstream transport; security cases written before the handler is exposed.
- Executors: unit tests with a mocked `fetch`.
- `features/`: React Testing Library in jsdom (ADR-019).
- Playwright: deferred.

## 13. Open Decisions

Tracked in one place: `DECISIONS.md` §5.

## 14. Maintenance

Update this document when module boundaries or dependency rules change. Record the reason in `DECISIONS.md`. Update §2 when the repository state changes in a way that affects the structure.
