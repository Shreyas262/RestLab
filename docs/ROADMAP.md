# Roadmap

**Status:** Accepted · **Last reviewed:** 2026-12-07
**Depends on:** `PROJECT_OVERVIEW.md`, `REQUIREMENTS.md`

## 1. Purpose

This roadmap describes the intended direction of RestLab in phases. It sets order and intent, not dates. Detailed milestones and acceptance criteria live in `PROJECT_PLAN.md`; current status lives in `PROGRESS.md`.

RestLab is a portfolio project that may later become a public developer tool. There is no commitment to building a SaaS product, so nothing below assumes accounts or hosting infrastructure.

## 2. Guiding Constraints

- Simplicity over feature count. RestLab simplifies API experimentation rather than matching full API platforms.
- Each phase should leave the application in a usable, documented state.
- Anything beyond the MVP is evaluated against actual need before it is scheduled.
- Scope changes are recorded in `REQUIREMENTS.md` and `DECISIONS.md` first.

## 3. Phase 1: Foundation

Done (M0 in `PROJECT_PLAN.md`).

Make the repository ready for feature work.

- Tooling and dependencies from `TECH_STACK.md` installed and configured.
- Working root layout and folder skeleton.
- `README.md` written. (`AGENTS.md` and the `docs/` set are already in place.)
- Scripts for linting, type checking, formatting, and testing.

## 4. Phase 2: MVP

Done on 2026-12-03 (M1 to M8 in `PROJECT_PLAN.md`).

Everything listed under "MVP Scope" in `REQUIREMENTS.md`:

- Request configuration (URL, method, parameters, headers, JSON and plain-text body).
- Request execution with user-selected browser-direct or backend proxy strategy, cancellation, and timeout.
- Response inspection (Overview, Body, Metadata) with JSON formatting and highlighting, and copy.
- User-saved request templates with optional passphrase encryption, guide pages, and a public API directory with "Try it" examples (ADR-026 to ADR-028).
- Distinct handling of validation, execution, HTTP, and processing outcomes.
- Responsive layout, light and dark themes, and accessibility baseline.
- A proxy with the security controls in `API_INTEGRATION.md` §6 in place.

## 5. Phase 3: Interface and Features

In progress. The interface redesign (M9, ADR-040 to ADR-043), cURL import and export (M10, ADR-044), response search and download (M11, ADR-045 and ADR-046), request history (M12, ADR-047), authentication (M13, ADR-048), the request and response fixes (M16, ADR-049 to ADR-051), and the guide revamp (M17, ADR-052) are done. Further improvements from the project owner's review of the interface come next (M18 and M19, ADR-053 and ADR-054). The others wait for an actual need.

| Enhancement                  | Milestone     | Notes                                                                                   |
| ---------------------------- | ------------- | --------------------------------------------------------------------------------------- |
| cURL import and export       | M10, done     | Paste a `curl` command to fill the editor, and copy a request as one                    |
| Response search and download | M11, done     | Particularly useful for large JSON                                                      |
| Request history              | M12, done     | In memory only, gone after a reload                                                     |
| Authentication support       | M13, done     | Bearer token, basic, and API key                                                        |
| Request and response fixes   | M16, done     | Common headers, no template without a URL, and Clear for the response                   |
| Guide revamp                 | M17, done     | Concept pages with cited sources                                                        |
| Directory usability          | M18           | Filters and leaner entries                                                              |
| Footer and information pages | M19           | Privacy, FAQ, and running RestLab yourself                                              |
| Template import and export   | Not scheduled | A file format for moving templates between browsers; encrypted templates stay encrypted |
| Collections and folders      | Not scheduled | Builds on saved templates                                                               |
| OpenAPI integration          | Not scheduled | Largest of the group                                                                    |

## 6. Phase 4: Hardening and Public Deployment

After the scheduled features, M16 to M19 (M15 in `PROJECT_PLAN.md`).

Raise confidence before sharing the tool more widely.

- End-to-end tests with Playwright.
- Accessibility review beyond the baseline. Automated checks already run in the component tests (ADR-038).
- Performance work on large responses.
- Public deployment on Vercel, browser-direct only (ADR-039). The README already has an install guide for people who need the proxy.
- A polished README.

## 7. Explicitly Out of Scope for Now

User accounts, cloud synchronization, and collaborative workspaces (`REQUIREMENTS.md` §5). These are not planned. Reconsider only if the project's direction changes, through a recorded decision.

## 8. Revisiting the Roadmap

Review after each milestone. Reordering, adding, or removing items is expected. Record meaningful changes in `CHANGELOG.md`.
