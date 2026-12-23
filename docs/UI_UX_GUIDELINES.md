# UI/UX Guidelines

**Status:** Accepted · **Last reviewed:** 2026-12-07

## 1. Design Direction

RestLab should have a clean, modern developer-tool aesthetic.

Design priorities:

- Minimal visual clutter.
- Clear information hierarchy.
- Consistent spacing and typography.
- Efficient request configuration.
- Readable response inspection.
- Responsive and accessible interactions.

## 2. Layout

### Desktop

Use a resizable split layout:

- Request editor on the left.
- Response inspector on the right.
- Adjustable divider between both sections.

Users should be able to allocate space according to their current task.

The split starts at 1280 px (ADR-034). The divider can be dragged, or focused and moved with the arrow keys, Home, and End; a double-click returns it to the middle. Each side keeps at least 30%. The position is not remembered after a reload.

From 1280 px the panels for templates, request, and response all fill the height of the window, so request and response start at the same size. Long content scrolls inside its panel, and Send stays in view. The panels are never lower than 34rem; in a shorter window the page scrolls (ADR-043).

The header and every page share one maximum width, 100rem (`max-w-page`), so their edges line up. Running text keeps a narrower reading width.

A panel with the tabs Templates and History sits to the left of the request editor as a narrow sidebar (16rem), always open. The tabs stand in its title strip. It appears from 1024 px, so between 1024 and 1280 px it stands beside the stacked editor and response.

### Tablet and Mobile

Use a stacked layout instead of the desktop split. The panel for templates and history becomes a collapsible section above the request editor, collapsed by default. Choosing a tab opens it. The button beside the tabs counts the entries of the selected list.

Ensure controls and response content remain usable without horizontal overflow.

The request bar follows the width of its pane, not of the window: method, URL, and Send on one row from 24rem, and below that Send under them in full width.

### Navigation

A slim header on every page holds the RestLab name with its mark, and links to the Playground, the Guide, and the Public APIs directory (§11). The current page is marked with `aria-current="page"`. The current page is a filled black (or white) item. A link to the GitHub repository and the theme button sit at the end of the header (§5). The header stays in view while scrolling from 640 px; below that it takes two rows and scrolls away. An unknown address shows a short "Page not found" page with links to the three main pages.

_(Planned, M19.)_ A footer closes every page, within the same maximum width as the header. It has the RestLab name with a one-line description, the links Guide, Public APIs, FAQ, Privacy, and Run RestLab yourself, and a GitHub link that opens in a new tab. Its links wrap into columns on narrow screens. On the playground it sits below the panels, which still fill the window from 1280 px, so it is reached by scrolling. Further pages are linked from the footer, not the header, which keeps its three links (ADR-054).

## 3. Request Editor

The request editor should contain:

In the title strip:

- What the editor holds (below, Unsaved edits).
- Save button, with a menu for Save as new once a template is loaded (Saved templates).
- cURL button, outlined, with a menu for Import cURL and Copy as cURL (cURL commands). It has only its icon when there is little room.
- New request button, outlined. It reads "New" when there is little room.

In the panel:

- HTTP method selector and URL input.
- Send button next to the URL, which becomes Cancel while a request is executing. Ctrl+Enter (or ⌘+Enter) sends from anywhere in the editor, but not from a dialog.
- The final URL, as a slim line that appears only when it differs from the typed one, for example because of query parameters or encoding. An API key from the Auth tab is masked in it.
- Execution strategy selector, labelled "Send from", in a strip at the bottom of the panel: Browser-direct (default, ADR-020) or Backend proxy. A short description next to it says what the selected strategy means. Where the proxy is off (ADR-039), Backend proxy is a disabled option, and the description says that it only works when you run RestLab yourself.
- Tabs for Params, Auth, Headers, and Body, in a list on the left with the content beside it. In a pane whose content is narrower than 24rem, as on phones, the tabs stay on top, because the fields beside them would be too small, and take a second row if they need it. All four arrow keys move between them in both layouts. Params and Headers show how many rows will be sent, and Auth shows 1 when it adds something.
- On the Auth tab, a type and only the fields it needs. Tokens, passwords, and keys are masked, each with a Show button. A line below says which header or parameter is sent, or warns why it will not be: set by hand elsewhere, or dropped by the browser or the proxy. Switching the type clears the fields and their errors (ADR-048).
- On the Headers tab, "Add header" opens a menu (ADR-049). "Custom header" comes first and adds an empty row, as the button does today. Below it are common headers, each with a short description: `Accept`, `Accept-Language`, `Content-Type`, `Cache-Control`, `If-None-Match`, and `If-Modified-Since`. Choosing one adds a row with the name filled in and focus on the value. A usual value is filled in and selected, so typing replaces it; otherwise an example is the placeholder. The `Content-Type` description says that it replaces the type from the Body tab. The last item, "Authorization: use the Auth tab", opens the Auth tab. The arrow keys move through the menu, and Escape closes it and returns focus to the button. After a row is removed, focus moves to the button.
- On the Body tab, the body type and a Format JSON button share one row, and the editor takes the rest of the panel. The button is there for a JSON body. It changes only white space. Invalid JSON shows its error under the field, which gets focus, until the next edit.

Support:

- Adding, editing, removing, enabling, and disabling query parameter rows.
- Adding, editing, removing, enabling, and disabling header rows.
- Choosing a body type (none, JSON, text) and editing body content. For GET the body editor is disabled and its content is kept but not sent (ADR-017).
- Clear validation feedback, shown next to the field it concerns.
- A warning on headers that will not be sent: those the browser refuses in browser-direct mode, or those the proxy drops in proxy mode.
- Visible execution state.

### Strategy guidance

- After a browser-direct `NETWORK_ERROR`, show a hint that CORS may be the cause and that the proxy strategy might help. Never switch strategy automatically.
- After a proxy `DESTINATION_BLOCKED`, explain that the proxy only reaches public addresses on ports 80 and 443, and that other destinations need browser-direct execution.
- After a proxy `NETWORK_ERROR`, say that the RestLab server did not answer. CORS is not a possible cause there.
- After `RESPONSE_TOO_LARGE`, name the limits. After one from the proxy, say that browser-direct execution allows more for a PDF or ZIP file (ADR-046).
- After `RATE_LIMITED`, say that all visitors share the proxy's limit, and to wait a minute or use browser-direct execution (ADR-037).
- Where the proxy is off, the `NETWORK_ERROR` hint says that the proxy only works when you run RestLab yourself. After `PROXY_UNAVAILABLE`, suggest browser-direct execution or running RestLab yourself (ADR-039).
- A hint follows the strategy that ran, not the one selected since. It is part of the status live region; a link to the strategies and CORS guide page follows outside it. Hints are text only: they never change the strategy or send anything.

### Unsaved edits

- **In the title strip.** "New request", or the name of the template or sample with its icon. Changes turn "New request" into "Not saved" and add "· Modified" to a name. A long name is cut off, never the state. A request from the history reads "From history". Assistive technology also hears "Template:" or "Sample:". In a narrow pane (below 28rem) this takes its own row. Template save errors appear at the top of the panel.
- **Confirmation.** Loading a template or sample, or starting a new request, shows a small badge beside it, "Loaded" or "Cleared", also when the editor was empty. It is announced politely in full, such as "Template loaded into the editor", and goes away after 4 seconds.
- **Question.** If there are unsaved changes, "Replace your unsaved edits?" comes first, with "Keep my edits" and "Replace". Escape keeps them. For a locked template it comes before the passphrase. Content whose template was deleted counts as unsaved, and so does a request whose history entry is gone.
- **Focus.** After Replace for a new request, focus moves to the URL. Otherwise it returns to where it was.
- **Leaving.** While the playground is open with unsaved changes, the browser asks before a reload, a closed tab, or another site. Moving between RestLab's pages keeps the editor and does not ask (ADR-042).

### cURL commands

- **Import.** Import cURL opens a dialog with a field for the command. A command pasted into the URL field is imported at once. Both ask first if there are unsaved changes, and "Keep my edits" leaves the command in the dialog. Nothing is sent, and "Send from" stays as it was. The title strip then says "Not saved", with the badge "Imported".
- **Refused commands.** The reason appears under the field, which gets focus, until the next edit. After a paste into the URL field, the dialog opens with the command and the reason.
- **Notes.** What was left out or changed is listed at the top of the request panel, under "Imported, with changes", until it is dismissed or the editor gets other content. The badge announces the notes as well.
- **Copy.** Copy as cURL confirms with the badge "Copied". A request with errors is not copied: the errors appear as after a refused Send, with "Command not copied." If the browser does not allow copying, a message appears at the top of the request panel.

### Saved templates

Templates are the user's own saved requests (ADR-026). Behavior:

- **Save.** Save sits in the title strip of the request panel and never sends the request. On a new request it opens a dialog that asks for a name and a storage choice. On a loaded template it updates the template at once (an encrypted one is re-encrypted with its unlocked key), and "Save as new" in the menu next to it opens the dialog.
- **Without a URL.** Save, Save as new, and the update of a loaded template are refused while the URL is blank. "Enter a URL to save the template." appears under the URL field, which gets focus, and "Template not saved." is announced with it (§8). The dialog does not open. The message goes away once a URL is typed. Anything else may still be unfinished (ADR-050).
- **Storage choice** in the save dialog, with no default selected:
  - "Encrypt with a passphrase": passphrase and confirmation fields, at least 8 characters, and the note that a forgotten passphrase cannot be recovered and that the name stays readable.
  - "Save without encryption": the warning "Saved in this browser as plain text. Anyone or anything with access to this browser profile can read it, including tokens and passwords."
- **List.** Most recently updated first. Each entry shows the name, then the method for plain templates or a lock icon with "Locked" or "Unlocked" for encrypted ones (their method is part of the ciphertext). The loaded template is marked with `aria-current` and "Loaded". Each entry has Lock (unlocked encrypted templates only), Rename, and Delete icon buttons with text labels for assistive technology.
- **Load.** Selecting a plain or unlocked template fills the editor, after the question above if there are unsaved changes, and opens the Body tab if the request has a body, otherwise Params. A locked template asks for its passphrase first. A wrong passphrase shows "The passphrase is wrong, or the template data is damaged." next to the field. Loading never sends the request and does not clear the current response.
- **Lock.** Lock forgets the key. A reload locks every template. Locking the loaded template detaches the editor from it: the editor keeps its content, and Save then creates a new template.
- **Rename and delete.** Rename edits the name in place. Delete asks for confirmation and names the template.
- **Errors.** A taken name appears under the name field in the save dialog. Other storage messages (unavailable, page not on HTTPS, full, limit of 50, not found) appear in the Templates tab or at the top of the request panel, near the action that caused them. Damaged records are counted, with a "Delete damaged records" action.
- **Focus.** After a rename, focus returns to that entry's Rename button. After a delete, also of damaged records, it moves to the Templates tab. After Lock, it moves to that template.
- Dialogs trap focus, close on Escape, and return focus to the control that opened them.

### History

The requests sent since the page was loaded, newest first, at most 50 (ADR-047).

- **Entry.** Method, status or "Failed", "Timed out", or "Cancelled", and the time, then the path with its query, then the host. A long path is cut off at the start, because its end tells requests to one API apart. The tooltip has the full URL and date. The status has the color from §5, and assistive technology also hears its words.
- **Load.** Selecting an entry fills the editor, with "Send from", after the question above if there are unsaved changes. It sends nothing. The entry in the editor is marked as a loaded template is. Moving between unchanged entries does not ask.
- **Remove.** Each entry has a Remove button, and "Clear" removes all. Neither asks, because the list is temporary anyway. Focus moves to the next entry's Remove button, or the one before, or the History tab.
- **How long.** The list says "Kept until you reload or close this page."
- **Height.** Below 1280 px, the list scrolls inside itself after 24rem, so the editor stays near.

## 4. Response Inspector

Above the tabs, a short status line states the outcome in words (for example "Success: 200 OK · 12 ms · 1.2 KB", "HTTP error: 404 Not Found · …", "Request failed: … (TIMEOUT)", "Request cancelled."). Only this line, with a processing error or a strategy hint (§3) when there is one, is a live region, so a large body is never read aloud.

While a request runs, a spinner and "Sending request…" stand next to the panel title. The last response stays in place, in greyscale so it stays readable, with a "Previous response" badge in the title strip, so the page does not jump and the scroll position is kept. The new outcome replaces it, also when it is a failure. After Cancel it stays, in color again, below "Request cancelled." Without an earlier response a placeholder is shown (ADR-041).

**Clear.** While the panel shows a response or a failure, a "Clear" button with an eraser icon stands in its title strip. Its accessible name is "Clear response", because the history has a Clear button too. It is disabled while a request runs. It asks "Clear the response?" with "It isn't kept anywhere, so you'll have to send the request again to see it.", and the answers "Keep it" and "Clear". Escape keeps it. After Clear the panel shows the empty state, "Response cleared." is announced, and focus moves to the first sample request. The editor and the history stay as they are (ADR-051).

Before the first Send, the prompt and the sample requests stand in the middle of the panel. The body, like the Overview, fills the panel, and the buttons for it sit beside the tabs, or below them in a narrow pane.

Provide three tabs. Body is selected first, and the selected tab is kept when a new response arrives:

### Overview

The complete normalized response as read-only, formatted JSON (`SYSTEM_DESIGN.md` §7.1). `parsedBody` is left out, because it duplicates `rawBody` and stringifying it would lose digits (ADR-025); base64 data is replaced by a short placeholder. Copy button for the JSON.

### Body

The response body only. Formatted and highlighted JSON (plain text with a note above 256 KB or with extreme nesting; ADR-023), plain text for textual types, a preview for raster images (ADR-024), an explicit empty state, and a "not displayed" message for other binary content. Copy button for textual bodies; it copies the text as shown (formatted JSON when formatted).

**Search.** A button with a magnifying glass sits before Copy, for JSON and text only. Its tooltip says "Search in body", and on hover or keyboard focus it widens to "Search" where there is room. It opens a find box over the top right corner of the body, with the field focused. The text gets room at the top, so the box does not cover its first lines for good.

- The box shows the count, such as "3 of 17", "1 of 1,000+", or "No results", which is announced, and buttons for the previous match, the next match, and close.
- The search starts shortly after typing stops. Enter moves to the next match and Shift+Enter to the previous one, around the ends. Escape closes the box and returns focus to the button.
- Matches have a yellow background. The current one is orange and underlined, and is scrolled into view.
- The search stays when another tab is shown or a new response arrives, which does not scroll (ADR-045).

**Download.** "Download body" saves the body as a file. It is an icon after Copy for JSON and text, and a button with words for images, for binary content, and for text that could not be decoded, where it is the only way to use the body (ADR-046).

### Metadata

A scannable view of status and status text, headers (as a table that wraps long names and values), duration, size (decoded body), content type, execution strategy, and execution outcome. In browser-direct mode, note that only CORS-exposed headers are visible. In a pane narrower than 28rem each label stands above its value.

The inspector must handle empty bodies, parsing failures, and unsupported content types gracefully. On a Failure result there is no response: show the failure state with its message instead of the tabs.

## 5. Visual Language

- Use shadcn/ui as the component foundation.
- Customize components to establish a consistent RestLab identity.
- Use monospaced typography for URLs, headers, JSON, and code-like content.
- Maintain consistent spacing, sizing, borders, and visual hierarchy.
- Avoid unnecessary decoration and excessive color. The interface is black, white, and grey; color marks only the response status, errors, JSON, and search matches (ADR-040, ADR-045).
- Templates and history, request, and response are panels with a title strip, on a grey canvas. The playground's canvas has a faint dot grid; never put text straight on it.
- Give actions, tabs, and empty states a Lucide icon next to their text. An icon without text needs an accessible name and a `title`.
- The response status is a badge: green for 2xx, grey for 3xx, amber for 4xx, red for 5xx, each with its own icon and the words from §4.
- Keep motion short. One rule in `globals.css` switches it off for people who prefer reduced motion.

### Theme

- Light and dark themes, both meeting the contrast requirements in §8.
- The default follows the operating system preference.
- A button named "Theme" is always visible in the page header. It shows a sun or a moon and opens a menu with System (default), Light, and Dark. A choice applies at once and is remembered in a cookie (ADR-018). System follows the operating system setting, also when it changes while the page is open.
- The correct theme is applied before first paint, with no flash of the other theme (ADR-033). Scrollbars and native controls follow it too.

## 6. Interaction and Feedback

Clearly communicate:

- Initial state.
- Loading state.
- Successful HTTP response.
- HTTP error response.
- Network or execution failure (with the failure reason).
- Cancelled request (neutral, not an error).
- Validation error.
- Response-processing error.

Prevent accidental duplicate submissions while execution is in progress.

Provide clear feedback for copy actions and other user interactions. Copy feedback is shown inline (for example the button briefly reads "Copied"), without a toast library.

## 7. Responsive Design

Support desktop, tablet, and mobile.

- Desktop: resizable side-by-side layout.
- Tablet: stacked layout with appropriately sized sections.
- Mobile: vertically stacked interface with accessible controls.
- Response content must not cause unintended page overflow.
- Wide JSON and headers should remain readable and navigable.

## 8. Accessibility

- Support keyboard navigation.
- Provide visible focus indicators. One rule in `globals.css` gives every focused element a 2px outline in `--ring`, which has at least 3:1 contrast in both themes. The divider's grip grows instead.
- Use semantic HTML and accessible controls.
- Associate form fields with labels.
- Maintain sufficient color contrast: 4.5:1 for text, also on muted and tinted backgrounds and on hover, and 3:1 for field borders and the focus outline. Colors that differ from the shadcn defaults for this are in `globals.css`.
- Communicate loading and execution states accessibly.
- Announce refused actions. After a failed Send, focus moves to the first problem and a hidden live region says "Request not sent." with its message. Copy as cURL does the same with "Command not copied.", and Save without a URL with "Template not saved." In the template dialogs, the import dialog, and the rename field, errors are alerts, and focus goes to the field.
- Do not rely on color alone to communicate status.

## 9. Developer Experience

Optimize the interface for frequent API experimentation.

- Keep request execution controls easy to reach.
- Make response metadata easy to scan.
- Preserve readable formatting for structured data.
- Provide copy functionality where useful.
- Keep configuration and response inspection visually distinct.

## 10. Design Principles

1. Prioritize usability over decoration.
2. Keep frequently used actions accessible.
3. Maintain consistency across components.
4. Make application states explicit.
5. Design for realistic API responses, including large and malformed payloads.
6. Prefer responsive behavior over simply shrinking desktop components.
7. Avoid introducing interactions that do not provide meaningful value.

## 11. Guide and Public API Directory

Help for first-time users lives on its own pages, so the playground stays uncluttered (ADR-028).

- **Guide** (`/guide`). Short pages at `/guide/<topic>`, each with one topic: sending a first request; parameters, headers, and body; reading the Overview, Body, and Metadata tabs; execution strategies and CORS; saved templates, storage, and encryption limits. Plain prose with short examples, a hub at `/guide` with the topics as cards under their group, and links between topics. Each topic page has the topic list, grouped as on the hub, beside the article from 1024 px, where it scrolls by itself when it is taller than the window. Below 1024 px it is a "Guide topics" section above the article that starts folded up. It has the current topic marked by `aria-current="page"`. "On this page" under the title links to every section, and previous and next links at the end stay within the group. The guide describes the product as built, so it changes with the product.
- **Public APIs directory** (`/apis`). One entry per API: name, what it offers, base URL, whether it needs a key, whether it works browser-direct, when it was last checked, and the sample request (method and final URL). Entries are grouped by category, with a list of in-page category links at the top. A search field labelled "Search APIs" sits above the category links. It filters as the user types, matching the name, description, category, and base URL; case and accents are ignored, and every word must match. Categories without matches are hidden, together with their links. A status line gives the count ("81 APIs", "12 of 81 APIs match.") or "No APIs match “…”." and is the only live region. The query is not kept in the URL. Each entry has a "Try it" link that opens the playground with the sample request in the editor, and a documentation link that opens in a new tab. The sample is not sent automatically (ADR-029).
- **Entry point.** Before the first Send, the empty response area shows "New here? Read the guide or try a public API," linking to both pages. Above it, four sample requests from the directory fill the editor when clicked and send nothing (ADR-029). The line sits below the status line, outside its live region, so the links are not announced.
- **Guide in two parts** _(Eight concepts are built, up to Authentication; the others are planned, M17.)_ `/guide` is a hub with two groups, "Using RestLab" (the topics above) and "Concepts", each with a short introduction and its topics as cards. A group is hidden while it has no topics. Concepts, in reading order: How HTTP works; URLs and query strings; HTTP methods; Status codes; Headers; JSON and media types; REST; Authentication; CORS and the same-origin policy; Redirects and caching; cURL. Topics stay at `/guide/<topic>`. The topic list beside an article shows both groups, and previous and next links stay within the group. Each page starts with a list of its sections. A concept page has an "In RestLab" section, with a "Try it" link where a directory sample fits, and ends with "Sources": each source with its title, publisher, and the date it was last checked, primary specifications first and MDN after them. External links open in a new tab and say so to assistive technology (ADR-052).
- **Directory filters** _(Planned, M18.)_ A filter bar holds the search field, a toggle chip for each category, and a "No key needed" chip. The category chips filter instead of jumping to a heading; any number can be on, and none means all. Each chip shows its count for the current search and filters. The bar stays in view below the header from 640 px. The status line names the filters that are on, and "Clear filters" appears when anything is set and in the empty result. An entry shows its name, the sample's method as a badge with its path, the description, the base URL, a "Key optional" badge where that applies, "Try it", and the documentation link. Browser-direct support and the check date are said once in the introduction; an entry shows its own date only when it differs (ADR-053).
- **Information pages** _(Planned, M19.)_ `/privacy`, `/faq`, and `/run-it-yourself`, linked from the footer (§2). Plain prose with the same reading width as the guide. The FAQ lists its questions first, and every answer stays visible, so find-in-page reaches it. Each answer links to the guide topic it comes from (ADR-054).
- The pages follow the same theme, typography, and accessibility rules as the playground.
