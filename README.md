# RestLab

A browser-based REST API playground. Configure an HTTP request, send it from the browser or through a Next.js backend proxy, and inspect the response.

Status: MVP complete, not deployed yet. See [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Features

- **Requests.** GET, POST, PUT, PATCH, and DELETE, with query parameters, headers, and JSON or text bodies. Rows can be switched off without deleting them, and the final URL is always visible.
- **Responses.** Status, timing, size, and headers, with formatted and highlighted JSON, plain text, and image previews. HTTP errors such as 404 are shown as responses, separate from network failures.
- **Saved templates.** Requests are saved only in your browser, as plain text or encrypted with a passphrase.
- **Guide and public API directory.** Short help pages, and 81 free APIs with a "Try it" link that fills in a sample request.
- **Interface.** Light and dark themes, full keyboard use, and a layout that works from phones to wide screens.

## Two ways to send

| Send from      | Use it when                                                                 | Limits                                                        |
| -------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Browser-direct | The API allows requests from web pages (CORS), including one on `localhost` | CORS blocks many APIs, and browsers hide some headers         |
| Backend proxy  | The API does not allow requests from web pages                              | Public addresses only, on ports 80 and 443, with a rate limit |

You choose; RestLab never switches on its own. The proxy accepts URLs from users, so it checks every address it connects to, including after redirects. The rules are in [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md).

## Limits

- A request stops after 15 seconds, and a response after 5 MB.
- There is no request history, sign-in, or sync between browsers. Clearing the browser's site data deletes saved templates.
- Do not put the proxy on a public server before the steps in `docs/API_INTEGRATION.md` §6.7 are done.

## Requirements

- Node.js 22.22.2 or later, or 24.15 or later (developed on Node 24). The app itself runs on 20.9, but the tests do not
- npm

## Setup

```sh
git clone https://github.com/Shreyas262/RestLab.git
cd RestLab
npm install
npm run dev
```

Then open http://localhost:3000.

## Scripts

| Script                 | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Start the development server                           |
| `npm run build`        | Create a production build                              |
| `npm run start`        | Serve the production build                             |
| `npm run lint`         | Run ESLint, including the layer import-direction rules |
| `npm run typecheck`    | Type-check with TypeScript (`tsc --noEmit`)            |
| `npm run format`       | Format all files with Prettier                         |
| `npm run format:check` | Check formatting without changing files                |
| `npm run test`         | Run all tests once with Vitest                         |
| `npm run test:watch`   | Run tests in watch mode                                |

## Stack

Next.js (App Router), React with the React Compiler, TypeScript (strict), Tailwind CSS v4, shadcn/ui on Radix, React Hook Form with Zod, Vitest and React Testing Library. Details in [`docs/TECH_STACK.md`](docs/TECH_STACK.md).

## Documentation

The documents in [`docs/`](docs/) are the source of truth:

- [`REQUIREMENTS.md`](docs/REQUIREMENTS.md) and [`PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md): scope
- [`ARCHITECTURE.md`](docs/ARCHITECTURE.md): code structure and dependency rules
- [`API_INTEGRATION.md`](docs/API_INTEGRATION.md): HTTP handling, proxy contract, SSRF controls
- [`DECISIONS.md`](docs/DECISIONS.md): architecture decisions and open questions
- [`PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) and [`PROGRESS.md`](docs/PROGRESS.md): plan and status
- [`CHANGELOG.md`](docs/CHANGELOG.md): history of changes

Contributor and agent rules are in [`AGENTS.md`](AGENTS.md).
