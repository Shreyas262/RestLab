# RestLab

A browser-based REST API playground. Configure an HTTP request, send it from the browser or through a Next.js backend proxy, and inspect the response.

Status: MVP complete, not deployed. [Install it](#install) to run it on your own computer. See [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Features

- **Requests.** GET, POST, PUT, PATCH, and DELETE, with query parameters, headers, and JSON or text bodies. Authentication with a bearer token, a user name and password, or an API key. Rows can be switched off without deleting them, and the final URL is shown whenever it differs from what you typed.
- **cURL.** Paste a `curl` command to fill the editor, and copy a request as a command for bash.
- **Responses.** Status, timing, size, and headers, with formatted and highlighted JSON, plain text, and image previews. Search in the body, copy it, or download it, also when it is a PDF or ZIP file. HTTP errors such as 404 are shown as responses, separate from network failures.
- **History.** The last 50 requests you sent, ready to load again until you reload or close the page.
- **Saved templates.** Requests are saved only in your browser, as plain text or encrypted with a passphrase. RestLab asks before unsaved edits are replaced.
- **Guide and public API directory.** Short help pages, and 81 free APIs with a "Try it" link that fills in a sample request. An FAQ, a privacy page, and install steps are linked at the bottom of every page.
- **Interface.** Light and dark themes, full keyboard use with Ctrl+Enter to send, and a layout that works from phones to wide screens.

## Two ways to send

| Send from      | Use it when                                                                 | Limits                                                        |
| -------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Browser-direct | The API allows requests from web pages (CORS), including one on `localhost` | CORS blocks many APIs, and browsers hide some headers         |
| Backend proxy  | The API does not allow requests from web pages                              | Public addresses only, on ports 80 and 443, with a rate limit |

The backend proxy works only when you run RestLab yourself. A copy deployed on Vercel is always browser-direct only, because Vercel's acceptable use policy prohibits proxies.

You choose; RestLab never switches on its own. The proxy accepts URLs from users, so it checks every address it connects to, including after redirects. The rules are in [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md).

## Limits

- A request stops after 15 seconds, and a response after 5 MB. For a PDF or ZIP file sent browser-direct, the limits are 30 seconds and 25 MB.
- The history is gone after a reload. There is no sign-in or sync between browsers. Clearing the browser's site data deletes saved templates.
- The proxy is meant for your own computer. Read [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md) §6.7 before you put it on a server that others can reach.

## Install

You need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) 20.9 or later, which includes npm. The commands are the same on Windows, macOS, and Linux.

1. Download RestLab and install its packages:

   ```sh
   git clone https://github.com/Shreyas262/RestLab.git
   cd RestLab
   npm install
   ```

2. Build it. This is needed once, and again after an update:

   ```sh
   npm run build
   ```

3. Start it:

   ```sh
   npx next start -H 127.0.0.1
   ```

4. Open http://localhost:3000. To use the proxy, set **Send from** to **Backend proxy**.

Press Ctrl+C in the terminal to stop RestLab. Run step 3 again to start it next time.

- **Keep `-H 127.0.0.1`.** It makes RestLab reachable only from your computer. Without it, other devices on your network may be able to open RestLab and use your proxy.
- **Port 3000 is taken?** Add another port, such as `-p 3001`, and open that address instead.
- **Use the same address every time.** The browser keeps saved templates separately for each address and port.

To update, stop RestLab, then run these and start it again:

```sh
git pull
npm install
npm run build
```

## Development

The tests need Node.js 22.22.2 or later, or 24.15 or later (developed on Node 24). After cloning and `npm install`, start the development server and open http://localhost:3000:

```sh
npm run dev
```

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
