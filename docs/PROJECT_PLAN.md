# Project Plan

**Status:** Accepted · **Last reviewed:** 2026-12-07
**Depends on:** `ROADMAP.md`, `ARCHITECTURE.md`, `TESTING_STRATEGY.md`, `DECISIONS.md`

## 1. Purpose

This plan breaks the work into milestones. Each milestone has a goal, deliverables, acceptance criteria, and the open decisions it must close. Target dates are intentionally omitted. Detailed status is in `PROGRESS.md`.

| Milestone                                   | Status                |
| ------------------------------------------- | --------------------- |
| M0 to M8: the MVP                           | Done on 2026-12-03    |
| M9: Interface Redesign                      | Done on 2026-12-03    |
| M10: cURL Import and Export                 | Done on 2026-12-04    |
| M11: Response Search and Download           | Done on 2026-12-04    |
| M12: Request History                        | Done on 2026-12-04    |
| M13: Authentication Helper                  | Done on 2026-12-04    |
| M14: Environment Variables                  | Dropped on 2026-12-04 |
| M15: End-to-End Tests and Public Deployment | Planned, next         |
| M16: Request and Response Panel Fixes       | Done on 2026-12-15    |
| M17: Guide Revamp                           | Done on 2026-12-24    |
| M18: Directory Usability                    | Done on 2026-12-24    |
| M19: Footer and Information Pages           | Done on 2026-12-24    |

M0 to M8 and M10 to M13 are kept as they were planned, and M9 was recorded after it was done. Where a later decision changed something, `DECISIONS.md` applies.

M16 to M19 were added on 2026-12-07 from the project owner's review of the interface. They run before M15, which keeps its number and comes last: first end-to-end tests, then the public deployment.

## 2. Working Method

- Every task follows the workflow in `AGENTS.md`: understand, plan, get approval, execute, verify, explain.
- A milestone may span several tasks. Each task ends with a working, checked state.
- Official documentation is checked before version-sensitive work. For Next.js, the version-matched docs in `node_modules/next/dist/docs/` come first.
- Each new dependency is proposed with a reason and approved before it is installed.
- Changes are left uncommitted. The project owner reviews and commits them. A suggested commit message and file list are provided at the end of each task, one logical change per commit.
- M15 is an outline. It starts with a detailed plan for approval. So do M17 and M19, for their content.
- A milestone is done only when its acceptance criteria and the Definition of Done in `TESTING_STRATEGY.md` §8 are met. At that point `PROGRESS.md` and `CHANGELOG.md` are updated.

## 3. Milestones

### M0: Foundation

**Goal.** A repository ready for feature work.

Suggested as four separate tasks and commits:

1. **App shell and config.** Fix the root layout (`<html>`, `<body>`, render `children`, import `globals.css`). Point the `@/*` alias at `./src/*` (ADR-001). Replace `@tailwindcss/turbopack` with `@tailwindcss/postcss` and `postcss.config.mjs`, and remove the Turbopack CSS rule (ADR-003).
2. **Formatting and scripts.** Install and configure Prettier. Add `typecheck`, `format`, and `format:check` scripts. Format existing files in a separate, formatting-only commit.
3. **Testing.** Install Vitest, `@vitejs/plugin-react`, jsdom, and React Testing Library (ADR-019; `vite-tsconfig-paths` replaced by Vite's native `resolve.tsconfigPaths`). Add `test` and `test:watch`. One trivial passing test proves the setup.
4. **Forms, UI kit, structure.** Install React Hook Form, Zod, and `@hookform/resolvers`. Run `shadcn init` (review the packages it adds). Create the folder skeleton (`ARCHITECTURE.md` §5). Add ESLint import-direction rules (ADR-021). Write `README.md` (purpose, requirements, setup, scripts).

Optional: decide OD-10 and add a CI workflow that runs lint, typecheck, format check, tests, and build.

**Acceptance.** `dev`, `build`, `lint`, `typecheck`, `format:check`, and `test` all run cleanly. A deliberate wrong-direction import fails `lint`.

### M1: Domain Core

**Goal.** The request and response domain, fully tested, with no UI.

**Deliverables**

- Request model and Zod schemas (ADR-006): parameter and header rows with enabled flags, body type and per-method rules (ADR-017), URL rules including credentials, final URL building.
- Normalized response model, decoding, content-type classification, parsing (ADR-007, ADR-014).
- Outcome categories and the shared failure codes (ADR-008, `API_INTEGRATION.md` §5).
- `ExecutionResult` and proxy envelope types in `execution/contract`. Closes OD-1.

**Acceptance.** Domain tests in `TESTING_STRATEGY.md` §4.1 pass. No React or Next.js imports in `domain/`.

### M2: Browser Execution and State

**Goal.** Send a request from code and get a normalized result.

**Deliverables**

- Browser executor: combined cancel and timeout signal, `cache: "no-store"`, byte-counting read with size limit, decoding, timing.
- Shared normalization applied to Fetch responses.
- Execution state machine hook with Cancel and unmount abort (ADR-010).
- Confirm the timeout and size values (OD-3, first half).

**Acceptance.** Execution tests in §4.2 pass for the browser executor. HTTP errors are returned as responses, and network failures, timeouts, and cancellations as failures with the right codes.

### M3: Request Editor

**Goal.** Users can configure and send a request (browser-direct only, ADR-020).

**Deliverables**

- URL input with final URL preview, method selector, Send/Cancel button.
- Params, Headers, and Body tabs with row add, edit, remove, enable, and disable. Body type selector; body disabled for GET.
- Validation feedback, including the forbidden-header warning.
- A basic stacked page layout and the result wired to a minimal output, replaced in M4.

**Acceptance.** Editor component tests pass. Fully keyboard operable with labeled controls.

### M4: Response Inspector

**Goal.** Users can inspect any outcome.

**Deliverables**

- Overview, Body, and Metadata tabs as defined in `UI_UX_GUIDELINES.md` §4.
- In-house JSON highlighter (ADR-015), plain-text and fallback rendering, inline copy feedback.
- Distinct displays for initial, loading, success, HTTP error, execution failure, cancelled, and processing error.
- Close OD-6 (display threshold) and OD-7 (binary display).

**Acceptance.** Inspector component tests pass. Empty, malformed, binary, and large responses display usefully. Response content is never injected as HTML.

### M5: Saved Templates and Guide

**Goal.** Let users save and re-send their own requests, and help first-time users get started (ADR-026 to ADR-028).

**Deliverables**

1. Scope change recorded: FR-03 rewritten, FR-09 added, ADR-026 to ADR-028, OD-12 opened.
2. Template model (`domain/templates`), IndexedDB store, and Web Crypto encryption (`features/templates`), with tests using `fake-indexeddb`.
3. Templates UI: a saved-templates panel, Save and Save as new, the encryption choice with the plain-text warning, unlock and lock, rename, delete with confirmation, and a "Modified" marker.
4. Guide pages, the public API directory with "Try it" links, a header navigation, and a guide link in the empty response area. Close OD-12 first. Each directory entry is checked against its current documentation.

**Acceptance.** Templates survive a reload, and encrypted ones need their passphrase again after it. Damaged records and missing storage show a message instead of breaking the page. Every directory sample passes the request schema. Manual run of each "Try it" sample against its real API (deferred to M8 on 2026-12-02).

### M6: Backend Proxy

**Goal.** Safe proxy execution and strategy selection.

**Deliverables**

1. Spike: choose how to connect to the validated address (OD-2) and record the ADR.
2. Destination policy, redirect handling, timeout, size limits, and incoming checks, with the test matrix in `TESTING_STRATEGY.md` §4.3 written first. Close OD-3 (second half), OD-4, and OD-5.
3. `POST /api/execute` Route Handler and proxy executor.
4. Strategy selector in the editor (default browser-direct), CORS hint, and blocked-destination explanation.

**Acceptance.** The full §4.3 matrix passes before the endpoint is reachable beyond local development. Upstream errors arrive as responses, never as proxy failures. The strategy never changes on its own.

### M7: Responsive Layout, Theme, and Accessibility

**Goal.** A polished, usable interface across screen sizes and themes.

**Deliverables**

- Resizable split layout on desktop; stacked layout on tablet and mobile.
- Light and dark themes with a toggle and preference cookie (ADR-018). OD-8 was decided first (ADR-033).
- Focus indicators, contrast in both themes, and accessible loading and error announcements.
- No horizontal overflow with wide JSON and headers.

**Acceptance.** Manual checks in `TESTING_STRATEGY.md` §7 pass. Theme choice survives a reload with no flash.

### M8: MVP Hardening

**Goal.** Meet the acceptance criteria in `REQUIREMENTS.md` §8.

**Deliverables**

- Walkthrough of every acceptance criterion and manual check, including the browser checks of M3 to M6 that were deferred to this milestone.
- Review of error messages for leaked detail, and a security review of the proxy and of template storage and encryption.
- Decide the deployment target and rate limiting (OD-9) before any public deployment. Decide OD-11.
- Documentation brought in line with the implementation.

**Acceptance.** Every criterion in `REQUIREMENTS.md` §8 is met and demonstrable.

### M9: Interface Redesign

**Goal.** A clear, minimal interface that does not lose the user's work.

**Deliverables**

- A black and white look with panels, icons, status badges, and a theme menu (ADR-040).
- A question before unsaved edits are replaced, a New request button, the last response kept while sending, Ctrl+Enter, and Format JSON (ADR-041).
- The browser's own question before unsaved edits are left behind (ADR-042).
- Panels that fill the window, and a compact request panel (ADR-043).

**Acceptance.** No contrast problems in either theme, and no sideways overflow from 320 to 1920 px. Unsaved edits in the playground are never replaced without a question.

### M10: cURL Import and Export

**Goal.** Move requests between RestLab and a terminal, API documentation, or the browser's developer tools.

**Deliverables**

- Decide which shells' quoting (for example bash, cmd, and PowerShell) and which `curl` options are supported, and record it in an ADR.
- A parser in `domain/request` that turns a `curl` command into a request: URL, method, headers, and body. Options it does not support are reported, never dropped silently.
- Import in the editor. It goes through the question about unsaved edits (ADR-041) and never sends the request.
- Copy as cURL, with what RestLab would send: the final URL, the enabled headers, the derived `Content-Type`, and the body.
- The guide describes both.

**Acceptance.** Exporting a request and importing the result gives an equivalent request. An invalid command shows a message and leaves the editor unchanged. Quotes, `$`, and line breaks in a value cannot end the quoting of an exported command.

### M11: Response Search and Download

**Goal.** Find something in a large response, and keep a copy of it.

**Deliverables**

- Search in the Body tab, with a match count, next and previous, and keyboard use. It works on formatted JSON and on plain text.
- Download of the body, with a file name and extension that fit its content type.
- Decide whether binary bodies can be downloaded. Their bytes are not kept today (`API_INTEGRATION.md` §4.2).

**Acceptance.** Search stays usable on a body at the 5 MB limit. A downloaded text body holds the text as received, not the formatted view. Response content is still never rendered as HTML.

### M12: Request History

**Goal.** Find a request again that was sent earlier but not saved.

**Deliverables**

- Close OD-13 first: where the history is kept. If it survives a reload, the storage rules in ADR-026, `REQUIREMENTS.md` (FR-07, NFR-05), and `AGENTS.md` change with it.
- A list of sent requests with method, URL, time, and outcome, up to a fixed number.
- Loading an entry into the editor, through the question about unsaved edits. It never sends the request.
- Removing one entry, and clearing the list.

**Acceptance.** The history holds no more than the decision allows and is never sent to the server. The interface says what is kept, and for how long.

### M13: Authentication Helper

**Goal.** Set up common authentication without writing headers by hand.

**Deliverables**

- An Auth tab for none, a bearer token, basic authentication, or an API key in a header or query parameter.
- A change to the request model and its schemas, and a migration for saved templates (ADR-026).
- A rule for a request that also sets the same header by hand.
- cURL import and export, and the history, handle the new field.
- A review of how the credentials travel through the proxy, its redirects, and its log (`API_INTEGRATION.md` §6.4 and §6.5).

**Acceptance.** Templates saved before the change still load, also encrypted ones. Both strategies send the same credentials. Credentials never appear in logs or error messages.

### M14: Environment Variables

Dropped by the project owner on 2026-12-04, because there is no need for it. Nothing was built. M15 keeps its number.

### M15: End-to-End Tests and Public Deployment

Runs next, after M19 (§4).

**Goal.** Raise confidence, then share RestLab publicly.

**Deliverables**

- Playwright, with the flows in `TESTING_STRATEGY.md` §4.5, also in continuous integration.
- An accessibility review beyond the baseline, and performance work on large responses.
- Deployment on Vercel, browser-direct only (ADR-039), and a README with a link to it.
- A new version in `CHANGELOG.md`.

**Acceptance.** The end-to-end tests pass in continuous integration. The manual checks in `TESTING_STRATEGY.md` §7 are repeated on the deployed site, except those that need the proxy. There, `POST /api/execute` answers with `PROXY_UNAVAILABLE`.

### M16: Request and Response Panel Fixes

**Goal.** Fewer typed headers, no empty templates, and a way back to the empty response panel.

Three tasks, one commit each:

1. **Common headers** (ADR-049). "Add header" opens a menu with "Custom header" and six common headers, and points to the Auth tab for `Authorization`. The list shares the browser's and the proxy's header lists, so it offers nothing that would be dropped.
2. **A template needs a URL** (ADR-050). Save, Save as new, and updates are refused while the URL is blank, at the URL field, as a refused Send is. The store refuses too. ADR-026 gets a note.
3. **Clear response** (ADR-051). A Clear button in the response panel's title strip, a question, and a way back to the idle state in `useExecution`.

**Acceptance.** A custom header is added as before, through the menu. A template cannot be saved without a URL, by any path, and the user learns why at the URL field. An old template without a URL still loads. Clear returns the panel to the empty state only after "Clear", and never while a request runs. No contrast problems in either theme, and no sideways overflow from 320 to 1920 px.

### M17: Guide Revamp

**Goal.** A guide that teaches the concepts RestLab is built on, and cites where they come from.

**Deliverables**

1. **Structure** (ADR-052), done on 2026-12-23. The hub at `/guide` with the groups "Using RestLab" and "Concepts", the grouped topic list, the list of sections on each page, and the sources as data with their test. The five existing topics move into the first group without changing their addresses.
2. **Concept pages**, in three batches, each with a plan of its content and sources for approval first:
   - How HTTP works; URLs and query strings; HTTP methods; Status codes. Done on 2026-12-23.
   - Headers; JSON and media types; REST; Authentication. Done on 2026-12-24.
   - CORS and the same-origin policy; Redirects and caching; cURL. Done on 2026-12-24.
3. **Sources.** Candidates, confirmed and dated when the page is written: RFC 9110 (HTTP Semantics), RFC 9111 (HTTP Caching), RFC 9112 (HTTP/1.1), RFC 3986 (URI), the WHATWG URL and Fetch Standards, RFC 5789 (PATCH), the IANA registries of status codes, field names, and media types, RFC 8259 (JSON), RFC 6838 (media types), Fielding's dissertation, chapter 5 (REST), RFC 6750 (bearer tokens), RFC 7617 (basic authentication), the curl manual and "Everything curl", and MDN for each topic. Checking them reaches external sites, which is asked for before each batch.

**Acceptance.** Every concept page has an "In RestLab" section and at least one primary source with a date. Existing guide links still work. The guide still has no client JavaScript of its own. The guide describes the product as built.

### M18: Directory Usability

**Goal.** Find a fitting API quickly, on any screen.

**Deliverables** (ADR-053)

- A filter bar with the search, a chip for each category, and a "No key needed" chip, with counts, that stays in view from 640 px.
- "Clear filters", and a status line that names the filters.
- Leaner entries: a method badge with the sample's path, a "Key optional" badge where that applies, and the browser-direct note and check date said once in the introduction.

**Acceptance.** Filters and search combine, and the counts match what is shown. The prerendered page holds the full list. Keyboard and screen reader use as on the current page. No sideways overflow from 320 to 1920 px.

### M19: Footer and Information Pages

**Goal.** Answer common questions without crowding the header.

**Deliverables** (ADR-054)

1. **Footer** on every page, from the root layout, with the links to the guide, the directory, the information pages, and GitHub.
2. **Privacy** (`/privacy`), **FAQ** with the keyboard shortcuts (`/faq`), and **Run RestLab yourself** (`/run-it-yourself`). The content of each is planned for approval first. Links to the install guide on GitHub point to the new page.

**Acceptance.** The footer is on every page, also the not-found page, and the playground's panels still fill the window from 1280 px. The privacy page matches the storage rules in `AGENTS.md`. The install page matches `README.md`. Every internal link points to an existing page.

## 4. Dependencies Between Milestones

```mermaid
flowchart LR
    M0 --> M1 --> M2 --> M3 --> M4 --> M7 --> M8
    M1 --> M5
    M3 --> M5
    M4 --> M5
    M2 --> M6
    M3 --> M6
    M6 --> M8
    M5 --> M8
    M8 --> M9 --> M10 --> M11 --> M12 --> M13 --> M16 --> M17 --> M18 --> M19 --> M15
```

M0 comes before everything. M5 and M6 can run in either order. M6 needs M3; M5 also needs M4, for the guide link in the empty response area. M7 follows M4 and should include the strategy selector if M6 is done by then.

M10 to M15 run in the order the project owner chose on 2026-12-04. M10, M11, and M12 do not need each other. M13 changes the request model, so it also updates what M10 and M12 built.

M16 to M19 follow the order of the project owner's review on 2026-12-07, and do not need each other. M19's FAQ links to the concept pages of M17. M15 comes last, so its end-to-end tests cover what M16 to M19 add.

## 5. Risks

| Risk                                             | Mitigation                                                                                                     |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| SSRF protection incomplete or bypassable         | Test matrix (M6) and security review (M8) done. Before public exposure, the steps in `API_INTEGRATION.md` §6.7 |
| DNS rebinding cannot be closed with native Fetch | Closed by ADR-030: `node:https` with a validating `lookup`, confirmed by the M6 spike                          |
| CORS limits browser-direct usefulness            | Clear UI hints; user-chosen proxy strategy; documented limits                                                  |
| Public example APIs change or go down            | Directory samples are starting points with a "last checked" date; manual check; no live APIs in tests          |
| Secrets saved in browser storage                 | Per-template passphrase encryption (ADR-027), a plain-text warning, never sent to the server, reviewed in M8   |
| Large responses freeze the UI                    | Size limit while reading (M2); display threshold and plain-text fallback (M4)                                  |
| Theme flash or Cache Components friction         | Closed by ADR-033: a script in `<head>` applies the theme before the first paint, and pages stay prerendered   |
| Version drift in Next.js, React, or Tailwind     | Check official documentation before version-sensitive work; record upgrades in `CHANGELOG.md`                  |
| The request model changes after M10 and M12      | M13 includes the template migration and the updates to cURL and history                                        |
| Credentials kept in more places                  | The history is in memory only (ADR-047). M13 includes a review of credential handling                          |
| Guide content is wrong or goes out of date       | Primary sources with a check date (ADR-052), "In RestLab" sections checked with each change to the product     |
| Information pages drift from the product         | The privacy and install pages are in the manual checks before a release (`TESTING_STRATEGY.md` §7)             |
| Scope creep in a first production-level project  | Follow the roadmap; record scope changes in `REQUIREMENTS.md` and `DECISIONS.md` before implementing them      |

## 6. Out of Plan

Template import and export, collections and folders, and OpenAPI integration are not scheduled (`ROADMAP.md` §5). Environment variables were dropped (M14). User accounts, cloud synchronization, and collaborative workspaces are not planned (`ROADMAP.md` §7).
