# RestLab — Requirements

**Status:** Accepted · **Last reviewed:** 2026-12-07

## 1. Purpose

This document defines the functional and non-functional requirements for RestLab.

It establishes the expected application behavior, MVP boundaries, constraints, and acceptance criteria.

## 2. Functional Requirements

### FR-01: Request Configuration

The application must allow users to configure HTTP requests.

Requirements:

- Enter and edit a request URL.
- Select an HTTP method.
- Configure query parameters.
- Add, edit, remove, enable, and disable query parameters.
- Configure request headers.
- Add, edit, remove, enable, and disable request headers.
- Choose a common header from a list, which fills in its name and a usual value, or add a custom header (ADR-049).
- Configure request bodies for supported methods.
- Support no body, JSON, and plain-text request bodies.
- Validate required request configuration before execution.

Body rules per method are defined in `API_INTEGRATION.md` §2.2 (GET never sends a body; DELETE may send an optional body).

### FR-02: HTTP Method Support

The application must support:

- GET
- POST
- PUT
- PATCH
- DELETE

Each method must produce an appropriately configured HTTP request.

### FR-03: Saved Request Templates

Users must be able to save their own requests as templates and send them again later (ADR-026).

- Save the current request (URL, method, parameters, authentication, headers, body, strategy) as a named template. Names are unique, ignoring case.
- List saved templates and load one into the editor. Everything stays editable after loading.
- Update a loaded template, save it as a new template, rename it, and delete it after a confirmation.
- Show what the editor holds (a new request, a template, or a sample), and whether it has unsaved changes.
- Ask before a template, a sample, or a new request replaces unsaved changes (ADR-041).
- Have the browser ask before the playground is left or reloaded with unsaved changes (ADR-042).
- Let the user clear the editor and start a new request.
- Refuse to save a template, also as an update or as a new one, while the URL is blank, and say so at the URL field. Everything else may still be unfinished (ADR-050).
- When saving, let the user choose between encrypting the template with a passphrase and saving it without encryption. Saving without encryption shows a warning that the data is stored as plain text (ADR-027).
- An encrypted template asks for its passphrase before it loads. It stays unlocked until the page reloads or the user locks it. A forgotten passphrase cannot be recovered.
- Templates are stored only in the user's browser. They are never sent to the server, and there is no account or sync.
- Damaged stored data, full storage, or a browser without storage must produce a clear message and must not break the rest of the application.

Predefined generic presets are not provided (ADR-026). Ready-made examples are part of FR-09.

### FR-04: Request Execution

The application must:

- Execute configured HTTP requests.
- Let the user choose the execution strategy: browser-direct or backend proxy. Browser-direct is the default. A build made on Vercel has no proxy, and says so (ADR-039).
- Never switch execution strategy automatically after a failure.
- Send configured query parameters and headers.
- Send request bodies where applicable.
- Display an appropriate loading state.
- Prevent accidental duplicate submissions while a request is executing.
- Let the user cancel a request that is executing.
- Stop waiting after a timeout and report it as an execution failure.
- Handle unsuccessful requests and network failures.
- Display the resulting response. Keep the last one visible, marked as previous, while the next request runs and after it is cancelled (ADR-041).

### FR-05: Response Inspection

The application must provide structured response information.

**Response metadata:**

- HTTP status code.
- HTTP status text.
- Response headers.
- Request execution duration.
- Response size.

**Response body:**

- Display formatted JSON responses.
- Provide syntax highlighting for JSON.
- Display plain-text responses.
- Preview common raster image responses (PNG, JPEG, GIF, WebP, AVIF, BMP, ICO).
- Display a meaningful fallback for unsupported content types.
- Provide a separate, easily identifiable response data view.
- Allow users to copy response content.
- Search formatted JSON and text, with a count and a way to move between matches (ADR-045).
- Download the body as a file, also when its type cannot be displayed (ADR-046).
- Clear the response after a confirmation, which brings back the empty panel with the sample requests (ADR-051).

The complete response information and response body must be distinguishable in the interface.

### FR-06: Error Handling

The application must distinguish four outcome categories (ADR-008):

| Category            | Covers                                                          |
| ------------------- | --------------------------------------------------------------- |
| Validation          | Invalid request configuration, detected before any network call |
| Execution           | Network failures, timeouts, cancellation, proxy failures        |
| HTTP error response | Responses with a 4xx or 5xx status                              |
| Response-processing | Parsing failures and unexpected or unsupported response formats |

Error messages must be understandable and provide useful information without exposing sensitive internal details.

An HTTP error status must not automatically be treated as a network failure.

### FR-07: Application State

The application must provide appropriate states for:

- Initial state.
- Validation error.
- Request execution.
- Successful response.
- HTTP error response.
- Execution failure (network, timeout, proxy).
- Cancelled request.
- Response-processing failure.

The request in the editor is temporary: it is lost on reload unless the user saves it as a template (FR-03). The request history is also lost on reload (FR-11). The stored values are saved templates in IndexedDB (ADR-026) and the theme preference cookie (ADR-018).

### FR-08: Theme

The application must offer light and dark themes with a visible toggle. The default follows the operating system preference. The user's choice persists across visits.

### FR-09: Guide and Public API Directory

The application must help first-time users without getting in the way of experienced ones (ADR-028).

- Guide pages that explain how to use RestLab: sending a first request, parameters, headers, and body, reading the response tabs, execution strategies and CORS, and saved templates with their storage and encryption limits.
- Guide pages that explain the concepts RestLab is built on: HTTP, URLs and query strings, methods, status codes, headers, JSON and media types, REST, authentication, CORS and the same-origin policy, redirects and caching, and cURL. Each ties the concept to RestLab and cites its sources, primary specifications first, each with the date it was last checked (ADR-052). _(The first four, up to status codes, are built; the others are planned, M17.)_
- A directory of free public APIs. Each entry states what the API offers, its base URL, whether it needs a key, whether it works browser-direct, and the date it was last checked.
- The directory can be searched, and filtered by category and by whether a key is needed. Where every entry works browser-direct and was checked on the same date, the page says so once instead of on each entry (ADR-053). _(Planned, M18.)_
- Entries are not restricted to JSONPlaceholder or DummyJSON.
- Each entry has a "Try it" action that opens the playground with a sample request. The sample is fully editable and can be saved as a template.
- The guide is reachable from the main navigation and from the empty response area.

### FR-10: cURL Import and Export

Users must be able to bring a request in from a `curl` command, and copy a request as one (ADR-044).

- Import a command written for bash or the Windows Command Prompt, through a dialog or by pasting it into the URL field.
- Importing fills the editor, keeps the chosen execution strategy, and sends nothing. It asks before it replaces unsaved changes, and the result counts as not saved.
- Say what was left out or changed. Refuse a command that RestLab would turn into a different request, and leave the editor unchanged.
- Copy a valid request as a command for bash. Nothing in a value may run in the shell.
- The mapping is in `API_INTEGRATION.md` §2.6.

### FR-11: Request History

Users must be able to find a request again that they sent but did not save (ADR-047).

- List the last 50 sent requests, newest first, with method, URL, time, and status or failure. Failed and cancelled requests are included, and requests that were refused before sending are not.
- Load an entry into the editor with everything the request held. This sends nothing, and asks before it replaces unsaved changes.
- Remove one entry, or all of them.
- Keep the history in memory only, without responses. It is gone after a reload, is never stored or sent to the server, and the list says how long it is kept.
- Locking or deleting an encrypted template removes the requests that were sent from it.

### FR-12: Authentication

Users must be able to set up common authentication without writing headers by hand (ADR-048).

- Offer no authentication, a bearer token, basic authentication, and an API key in a header or a query parameter.
- Both execution strategies and a copied `curl` command send the same credentials.
- A header or parameter that the user sets by hand wins over the authentication setting, and the interface says so.
- Switching the type clears what was entered for the last one.
- Secrets are masked until the user shows them. The final URL and the history never show an API key from this setting.
- Templates and the history keep the setting. Templates saved before it existed still load, also encrypted ones.
- Credentials never appear in logs or error messages.
- The rules are in `API_INTEGRATION.md` §2.7.

### FR-13: Footer and Information Pages

_(Planned, M19.)_ The application must answer common questions outside the playground (ADR-054).

- A footer on every page links to the guide, the directory, the FAQ, the privacy page, the page on running RestLab yourself, and the GitHub repository.
- A privacy page says what RestLab stores, where, and for how long, and what reaches a server.
- An FAQ page answers common problems and questions, lists the keyboard shortcuts, and links to the guide.
- A page explains why the public site has no proxy and how to run RestLab with it.

## 3. Non-Functional Requirements

### NFR-01: Usability

- Provide an intuitive developer-focused interface.
- Minimize unnecessary configuration steps.
- Maintain clear visual separation between request and response sections.
- Make important response information easy to identify.

### NFR-02: Responsiveness

- Prioritize desktop layouts.
- Support tablet and mobile screen sizes.
- Maintain usability across supported display sizes.
- Avoid horizontal overflow and inaccessible controls.

### NFR-03: Performance

- Keep request configuration interactions responsive.
- Avoid unnecessary component rendering.
- Handle reasonably large API responses without unnecessarily blocking the interface.
- Display request execution feedback promptly.

No timing targets are set. These limits keep the interface responsive:

- A request stops after 15 seconds, and a response body after 5 MB. For a PDF or ZIP file sent browser-direct, the limits are 30 seconds and 25 MB (`API_INTEGRATION.md` §3 and §4.4).
- Search counts and marks at most 1,000 matches (ADR-045).
- JSON above 256 KB is shown as plain text, without formatting and highlighting (ADR-023).

### NFR-04: Reliability

- Handle unsuccessful HTTP responses.
- Handle network interruptions and timeouts.
- Handle empty responses.
- Handle invalid JSON.
- Handle unexpected content types.
- Avoid leaving the interface in a permanent loading state after failures.

### NFR-05: Security

- Validate and handle user-provided URLs safely.
- Avoid exposing sensitive information in error messages.
- Store request information only when the user saves a template, only in the user's browser, and offer passphrase encryption (ADR-026, ADR-027). Never send stored templates to the server. Keep the request history in memory only (ADR-047).
- Protect the backend proxy against Server-Side Request Forgery and abuse (`API_INTEGRATION.md` §6).
- Prevent unsafe rendering of external response content.

### NFR-06: Accessibility

- Support keyboard navigation.
- Provide accessible labels for interactive controls.
- Maintain sufficient color contrast.
- Communicate loading and error states accessibly.
- Avoid relying exclusively on color to convey information.

### NFR-07: Maintainability

- Use TypeScript.
- Maintain clear separation of responsibilities.
- Avoid unnecessary dependencies and abstractions.
- Follow consistent coding conventions.
- Keep documentation synchronized with implementation.

## 4. MVP Scope

The MVP includes:

1. Request URL configuration.
2. HTTP method selection.
3. GET, POST, PUT, PATCH, DELETE support.
4. Query parameter management.
5. Request header management.
6. JSON and plain-text request bodies.
7. User-saved request templates, optionally encrypted with a passphrase.
8. Guide pages and a public API directory with "Try it" examples.
9. Custom request configuration.
10. Request execution with a user-selected strategy: browser-direct or backend proxy.
11. Request cancellation and timeout.
12. Response metadata inspection.
13. Response body formatting.
14. JSON syntax highlighting.
15. Response copying.
16. Loading, success, cancelled, and error states.
17. Basic response content-type handling.
18. Light and dark themes with a toggle.

## 5. Out of Scope for MVP

The MVP left these out. cURL import and export (FR-10, M10), response search and download (FR-05, M11), request history (FR-11, M12), and authentication (FR-12, M13) were added after it. Improvements to the request and response panels (M16), the guide (M17), and the directory (M18), and a footer with information pages (FR-13, M19) are scheduled (`PROJECT_PLAN.md` §3).

Not scheduled:

- Template import, export, and sync between browsers.
- Collections and folders.
- Response filtering.
- OpenAPI integration.

Not planned:

- Environment variables (dropped, `PROJECT_PLAN.md` M14).
- Predefined generic request presets (replaced by saved templates, ADR-026).
- User accounts.
- Cloud synchronization.
- Collaborative workspaces.

The requirements in §2 describe RestLab as it is today, except those marked _(Planned, Mnn.)_, which are accepted but not built yet. The mark is removed when the milestone is done. Each new feature adds or changes its requirement when its milestone is planned.

## 6. External API Dependencies

Development started with:

- JSONPlaceholder: https://jsonplaceholder.typicode.com/
- DummyJSON: https://dummyjson.com/

The public API directory (FR-09) lists these and further APIs, each checked against its current documentation.

External API availability, response behavior, and browser access policies are outside RestLab's direct control.

## 7. Constraints and Assumptions

- The application is browser-based.
- RestLab has no user accounts.
- Request configurations are temporary unless the user saves them as templates.
- External APIs may impose CORS restrictions. In browser-direct mode a CORS block cannot be told apart from an unreachable server.
- Different APIs may require different request headers, payload structures, and authentication mechanisms.
- Response content types and response sizes may vary.
- Public APIs may become unavailable or change their behavior.

## 8. Acceptance Criteria

The MVP is functionally complete when the criteria below are met. All of them were checked on the production build and met on 2026-12-03 (`PROGRESS.md` §5).

- Users can configure and execute all five supported HTTP methods.
- Users can choose browser-direct or proxy execution, and the strategy never changes on its own.
- The proxy blocks the destinations listed in `API_INTEGRATION.md` §6.4, verified by tests.
- Users can cancel an executing request.
- Users can manage query parameters and request headers.
- Users can submit JSON and plain-text request bodies.
- Users can save, load, update, rename, and delete their own templates, with or without passphrase encryption, and the templates survive a reload.
- Users can read the guide and run a public API example from the directory with "Try it".
- Users can inspect complete response metadata and response data separately.
- Users can identify HTTP errors and network failures.
- Users can copy response content.
- Loading and failure states behave correctly.
- The application remains usable across desktop, tablet, and mobile displays.
- Users can switch between light and dark themes, and the choice persists.
- The documented functional requirements pass their corresponding tests.

## 9. Requirement Evolution

Requirements may evolve as implementation reveals additional constraints.

Changes affecting product scope, architecture, or significant functionality must be reviewed and documented before implementation.

New features must not introduce unnecessary complexity.
