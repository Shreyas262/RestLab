# API Integration

**Status:** Accepted · **Last reviewed:** 2026-12-04
**Depends on:** `SYSTEM_DESIGN.md`, `ARCHITECTURE.md`, `DECISIONS.md`

## 1. Purpose

This document specifies how RestLab turns a request configuration into an HTTP call and an HTTP response into the normalized response model. It covers request construction, response handling, failure codes, the proxy contract, proxy security controls, and known constraints of external APIs.

## 2. Request Construction

Both executors build the call from the same validated request model. Differences between strategies are limited to where the call happens and what the platform allows.

### 2.1 URL and query parameters

- The URL field holds the base URL. Query parameters are managed as rows (key, value, enabled) and merged into the final URL at execution time.
- Parameters already present in the URL string are preserved. Duplicate keys are allowed, since many APIs accept repeated keys.
- Disabled rows and rows with an empty key are skipped.
- Keys and values are percent-encoded with `encodeURIComponent` when the final URL is built, so a space becomes `%20`, not `+`. Half of a surrogate pair, which has no encoding, becomes U+FFFD. New parameters are appended after any existing query string, which is kept as written.
- Only `http` and `https` are accepted. Any other scheme fails validation.
- URLs containing credentials (`user:password@host`) fail validation in both strategies. Browser `fetch` rejects them, and the proxy must not forward them.
- The editor shows the final URL, read-only, whenever it differs from the typed one, so the user can see exactly what will be called. An API key from the Auth tab is shown as `*****`.

### 2.2 Methods and bodies

The body has a type: `none`, `json`, or `text`.

| Method           | Body                                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET              | Never sent. `fetch` rejects a GET with a body. The body editor is disabled; text typed earlier is kept in the editor but not sent, so switching methods loses nothing. |
| POST, PUT, PATCH | Optional (`none`, `json`, or `text`).                                                                                                                                  |
| DELETE           | Optional (`none`, `json`, or `text`). Some servers ignore a DELETE body; that is the server's choice (ADR-017).                                                        |

### 2.3 Headers

- Users add, edit, remove, enable, and disable headers as rows. Names are trimmed and validated as HTTP header tokens (RFC 9110 §5.6.2). Values must not contain CR, LF, NUL, or characters outside Latin-1, which Fetch rejects. Disabled rows and rows with an empty name are skipped.
- When a body is sent, `Content-Type` is derived from the body type (`json`: `application/json`, `text`: `text/plain`) unless the user sets one explicitly. A user-set value always wins.
- **Browser-direct:** browsers refuse to set certain "forbidden" request headers (for example `Host`, `Cookie`, `Origin`). Validation warns when a configured header cannot be sent in this strategy rather than letting it fail silently. See MDN's "forbidden request header" list. In proxy mode the same kind of warning covers the headers the proxy drops (§6.5).
- **Proxy:** only headers the user configured are forwarded. Nothing is copied from the incoming request to RestLab itself (§6.5).

### 2.4 JSON bodies

JSON bodies are checked with `JSON.parse` during validation so malformed JSON is reported before any network call. The body is sent as the user typed it, not re-serialized, to preserve formatting and ordering.

### 2.5 Caching

User-triggered requests must never reuse cached responses.

- Browser-direct: set `cache: "no-store"` on the call.
- Proxy: the Route Handler exports only `POST`, and non-`GET` Route Handlers are never cached (Next.js 16.4 Route Handlers docs). The upstream request is made fresh on every call and is not routed through any cache.

### 2.6 cURL commands

`src/domain/request/curl/` reads and writes `curl` commands (ADR-044). It never runs anything. What curl does was checked against curl 8.18.

**Reading the shell.** A command for bash or cmd is recognized by how it escapes quotes and line ends. Only the first command is read. Variables and `$(…)` stay as typed, with a note.

**Importing.** Each option of curl that concerns HTTP is in one table, `options.ts`:

| Use                  | Options                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Used                 | `-X`, `--url`, `-H`, `-d`, `--data-ascii`, `--data-binary`, `--data-raw`, `--data-urlencode`, `--json`, `-G`, `--url-query`, `-u`, `--oauth2-bearer`, `-A`, `-e`, `-b` with a value |
| Skipped              | Options that only change curl's output, and `-L`, `--compressed`, and `-g`, which match what RestLab does                                                                           |
| Left out with a note | Options that change the connection, such as `-k`, `-m`, `-x`, and `--http2`                                                                                                         |
| Refused              | Forms, files, logins other than basic and bearer, `-I`, `-r`, `--next`, a second URL, an unsupported method, and every unknown option                                               |

- The URL stays as written, with its query string. One without a scheme gets `http://`, as in curl.
- The method is POST when there is a body, unless `-X` or `-G` says otherwise. A body on GET is kept in the editor with a note, because it is not sent (§2.2).
- Credentials from `-u`, `--oauth2-bearer`, or the URL become an `Authorization` header. A header given with `-H` wins over one made from another option. The header then moves to the Auth tab if that sends exactly the same value (§2.7). Otherwise, for example with another scheme, it stays a row. API keys are not guessed from other headers or parameters.
- A body without a `Content-Type` gets `application/x-www-form-urlencoded`, as in curl. A JSON type with valid JSON gives a `json` body, everything else a `text` body. A `Content-Type` that RestLab derives itself (§2.3) gets no row.
- CRLF in a body becomes LF, with a note, because a text field can't hold it.
- Messages name options, never their values, which may be secrets.

**Copying.** The command is for bash and holds the final URL, the enabled headers, the credentials from the Auth tab, and the body, as `prepareRequest` returns them. This includes headers that the browser or the proxy would drop.

- Each value is in single quotes, or in `$'…'` when it has control characters.
- `--location` is always there, because RestLab follows redirects. `--globoff` is added for a URL with brackets or braces, and `--request` only when curl would choose another method.
- The body uses `--data-raw`, so a leading `@` is not read as a file name. A body with a null character can't be copied.

### 2.7 Authentication

The `auth` field of a request has a type, and only the fields of that type (ADR-048). `src/domain/request/auth.ts` turns it into one header or query parameter, and `prepareRequest` adds that, so both strategies and a copied `curl` command send the same.

| Type     | Sends                                                                                     | Refused before sending                                                                        |
| -------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `none`   | Nothing                                                                                   |                                                                                               |
| `bearer` | `Authorization: Bearer <token>`                                                           | An empty token, and one with spaces or characters outside printable ASCII                     |
| `basic`  | `Authorization: Basic <base64>` of `user:password` in UTF-8 (RFC 7617)                    | Both fields empty, and a colon in the user name                                               |
| `apiKey` | A header, or a query parameter after the others and encoded like them, with a chosen name | An empty name or key. In a header also an invalid name, and a value that Fetch rejects (§2.3) |

- Spaces around a token, an API key, and its name are dropped. In a user name or password they count.
- **Set by hand.** An enabled header row with the same name, ignoring case, is sent instead. For a query parameter, an enabled row or a parameter in the URL with exactly the same name is sent instead. The Auth tab says so.
- The Auth tab warns about an API key header that the browser or the proxy drops, as the Headers tab does.
- **Redirects to another origin.** Browsers and the proxy drop `Authorization`. The proxy also drops the API key header (§6.4). Browsers send it along, which RestLab can't prevent. An API key in the URL only follows if the server puts it in `Location`.
- Messages never repeat what was entered.

## 3. Execution and Timing

- Each execution creates one `AbortController` (ADR-010). Its signal is combined with a timeout signal, so one signal covers cancellation, unmount, and timeout. The failure code records which one fired (§5).
- **Timeout:** 15 seconds in both strategies (OD-3, decided 2026-11-26). A timeout is an execution failure, not an HTTP response. In proxy mode the server applies it to the upstream call, and the browser waits up to 30 seconds for the proxy's reply, so a slow download does not hide the proxy's own answer. Browser-direct, a PDF or ZIP file (§4.4) gets 30 seconds from the start. Its type is known only when the headers arrive, so those must still arrive within 15 seconds (ADR-046).
- **Duration** is measured with `performance.now()` from just before the call starts to just after the response body is fully read. In proxy mode, the server-measured upstream duration is reported; the round trip to the proxy is not included. The Metadata tab labels which one is shown.
- **Redirects:**
  - Browser-direct: the browser follows redirects automatically and does not expose intermediate hops. The final response is what RestLab sees.
  - Proxy: redirects are handled manually and every hop is validated (§6.4).

## 4. Response Handling

### 4.1 Reading the body

The body is read once, as bytes, counting bytes as they arrive so the size limit (§4.4) can stop the read. The bytes are then decoded to text with `TextDecoder` when the content is textual, using the charset from `Content-Type` (default UTF-8). Byte sequences that are invalid in that charset are replaced with U+FFFD, so one bad byte does not hide a readable body. An unknown charset label gives a `DECODE_ERROR` processing error and no raw text, and the bytes are kept instead. The raw text is preserved. Parsing happens afterwards from that text (ADR-007).

### 4.2 Normalized response fields

| Field            | Source               | Notes                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status           | Response status      | Always present when a response exists                                                                                                                                                                                                                                                                                                                                     |
| Status text      | Response status text | May be empty. HTTP/2 and HTTP/3 have no reason phrase, so display "not provided", not a blank                                                                                                                                                                                                                                                                             |
| Headers          | Response headers     | List of name/value pairs as Fetch exposes them: names lowercased and sorted, repeated headers combined with `, `. On the server, the same list is built from the raw response headers (ADR-030), with `Set-Cookie` values listed one per entry. Browser-direct exposes only CORS-safelisted headers plus those in `Access-Control-Expose-Headers`, and never `Set-Cookie` |
| Duration         | §3                   | Milliseconds                                                                                                                                                                                                                                                                                                                                                              |
| Size             | Bytes read           | Decoded body bytes actually received (ADR-014). `Content-Length` is not used, since it can describe compressed bytes or be missing. Zero only for a genuinely empty body                                                                                                                                                                                                  |
| Content type     | `Content-Type`       | Stored as received, plus a derived classification                                                                                                                                                                                                                                                                                                                         |
| Raw body         | §4.1                 | Text, or absent for image, binary, undecodable, or empty bodies                                                                                                                                                                                                                                                                                                           |
| Body bytes       | §4.1                 | Base64, for a body without raw text that is not empty. `bodyBase64` in the model, used for the image preview and for downloads (ADR-024, ADR-046)                                                                                                                                                                                                                         |
| Parsed body      | Parsing step         | Present only when parsing succeeds                                                                                                                                                                                                                                                                                                                                        |
| Processing error | Parsing step         | Present only when parsing or decoding fails                                                                                                                                                                                                                                                                                                                               |
| Strategy         | Executor             | `browser` or `proxy`, for display only                                                                                                                                                                                                                                                                                                                                    |

### 4.3 Content-type classification

| Class          | Matches                                                                           | Body tab behavior                                                                                  |
| -------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| JSON           | `application/json`, `+json` suffixes                                              | Parse; format and highlight. On parse failure, show raw text and a processing error                |
| Text           | `text/*`, XML, and similar textual types                                          | Show as plain text                                                                                 |
| Image          | `image/png`, `jpeg`, `gif`, `webp`, `avif`, `bmp`, `x-icon`, `vnd.microsoft.icon` | Keep the bytes as base64 and show them as an image (ADR-024). SVG is text                          |
| Binary / other | Archives, other images, unknown                                                   | Do not render. Keep the bytes as base64 for download, and show a "not displayed" message (ADR-046) |
| Empty          | Zero-length body                                                                  | Show an explicit empty state                                                                       |
| Missing type   | No `Content-Type`                                                                 | Treat as text if it decodes cleanly (`TextDecoder` with `fatal: true`). Otherwise binary           |

HTML is text. It is displayed as text and never injected into the page (`ARCHITECTURE.md` §10).

### 4.4 Large responses

- Both strategies stop reading and return a `RESPONSE_TOO_LARGE` failure once the size limit of 5 MB (5 × 1024 × 1024 bytes; OD-3, decided 2026-11-26) is exceeded. The proxy enforces it regardless of what the client sends.
- Browser-direct, the limit is 25 MB for `application/pdf`, `application/zip`, and `application/x-zip-compressed`. The `Content-Type` decides, so a ZIP file sent as `application/octet-stream` keeps the usual limit. The proxy has no higher limit (ADR-046). The values are in `src/execution/limits.ts`.
- The display limit is separate: JSON above 256 KB, or nested so deeply that its indentation would pass 4 Mi characters, is shown as plain text without formatting or highlighting (ADR-023).

## 5. Failure Codes and Error Mapping

Every Failure result carries one code from this shared set. Both executors use the same codes, so the UI handles them in one place.

| Code                   | Meaning                                                            | Produced by                                     |
| ---------------------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| `NETWORK_ERROR`        | `fetch` rejected without a response (offline, DNS, refused, CORS)  | Browser, proxy executor reaching `/api/execute` |
| `TIMEOUT`              | The timeout fired                                                  | Browser, proxy                                  |
| `CANCELLED`            | The user cancelled, or the view unmounted                          | Browser, proxy executor                         |
| `RESPONSE_TOO_LARGE`   | Size limit exceeded while reading                                  | Browser, proxy                                  |
| `INVALID_REQUEST`      | Proxy request failed schema, content-type, or size checks          | Proxy                                           |
| `FORBIDDEN_ORIGIN`     | Proxy called from another site                                     | Proxy                                           |
| `DESTINATION_BLOCKED`  | Destination failed the SSRF policy                                 | Proxy                                           |
| `UPSTREAM_UNREACHABLE` | DNS, connection, or TLS failure upstream                           | Proxy                                           |
| `TOO_MANY_REDIRECTS`   | Redirect limit exceeded                                            | Proxy                                           |
| `RATE_LIMITED`         | Too many proxy calls, or a 429 from the hosting platform           | Proxy, proxy executor                           |
| `PROXY_UNAVAILABLE`    | This build has no proxy (§6.7)                                     | Proxy, proxy executor                           |
| `INTERNAL_ERROR`       | Unexpected proxy failure, or a malformed reply from `/api/execute` | Proxy, proxy executor                           |

`CANCELLED` is shown as a neutral "Request cancelled" state, not as an error.

| Situation                                         | Category            | Result                                    |
| ------------------------------------------------- | ------------------- | ----------------------------------------- |
| Invalid URL, malformed JSON body, bad header name | Validation          | No execution                              |
| Any failure code above                            | Execution           | Failure                                   |
| Upstream 4xx / 5xx                                | HTTP error          | Response (status, headers, and body kept) |
| JSON parse failure, undecodable body              | Response-processing | Response with a processing error          |

**Browser CORS caveat.** When a browser blocks a response for CORS reasons, `fetch` rejects with a generic network error that does not say why. RestLab cannot distinguish a CORS block from an unreachable server in browser-direct mode, so both become `NETWORK_ERROR`. The message for `NETWORK_ERROR` is neutral, because the proxy executor uses the code too. After a browser-direct failure the UI adds a hint that CORS is a possible cause and that the proxy strategy might help. It must not switch strategies automatically (ADR-005).

## 6. Backend Proxy

### 6.1 Endpoint

- Route: `POST /api/execute`, implemented as a Route Handler at `src/app/api/execute/route.ts`, on the Node.js runtime.
- Accepts the request model as JSON. Responds with the envelope in §6.2.
- Uses the Web `Request` and `Response` APIs. Only `POST` is exported, so Next.js answers other methods with `405`, except `OPTIONS`, which it answers with `204` and an `Allow` header.

### 6.2 Envelope (ADR-009)

The HTTP status of the proxy call describes the proxy, not the upstream API.

**Success.** HTTP 200. Body is `{ "ok": true, "response": NormalizedResponse }`. This applies to every upstream status, including 404 and 500. `parsedBody` is left out, and the proxy executor derives it from `rawBody` (ADR-009 note).

**Failure.** Body is `{ "ok": false, "error": { "code": FailureCode, "message": string } }`, with a failure code from §5 and a user-safe message.

Every reply has `Cache-Control: no-store`.

The types are `ProxyEnvelope` and `PROXY_FAILURE_STATUS` in `src/execution/contract/envelope.ts`, with the schema the client checks replies against. `NETWORK_ERROR` and `CANCELLED` describe the client's side and map to 500. The proxy produces `CANCELLED` only when the caller has gone away, so nobody receives that reply.

| Code                   | Proxy HTTP status                    |
| ---------------------- | ------------------------------------ |
| `INVALID_REQUEST`      | 400, or 415 for a wrong content type |
| `FORBIDDEN_ORIGIN`     | 403                                  |
| `DESTINATION_BLOCKED`  | 403                                  |
| `TIMEOUT`              | 504                                  |
| `UPSTREAM_UNREACHABLE` | 502                                  |
| `RESPONSE_TOO_LARGE`   | 502                                  |
| `TOO_MANY_REDIRECTS`   | 502                                  |
| `RATE_LIMITED`         | 429                                  |
| `PROXY_UNAVAILABLE`    | 403                                  |
| `INTERNAL_ERROR`       | 500                                  |

Messages must not reveal resolved IP addresses, internal hostnames, or stack traces. A blocked destination returns the same user-facing message regardless of why it was blocked.

The proxy executor on the client maps both shapes into the same `ExecutionResult` the browser executor returns. A non-JSON or malformed reply from `/api/execute` itself (for example a platform error page) is mapped to `INTERNAL_ERROR`, or to `RATE_LIMITED` when its status is 429. The client shows its own message for a failure code, not the text in the reply.

### 6.3 Incoming request checks

Where the proxy is off (§6.7), every call is refused with `PROXY_UNAVAILABLE` before anything is read. Otherwise, in order, before any upstream work:

1. **Content type.** Require `Content-Type: application/json`, with optional parameters; otherwise `INVALID_REQUEST` (415). This forces a CORS preflight for cross-origin callers. The answer to it has no CORS headers, so the browser stops the call.
2. **Origin.** Reject requests whose `Sec-Fetch-Site` header is present and not `same-origin`, or whose `Origin` header is present and does not match the request's `Host` (`FORBIDDEN_ORIGIN`). Host and port are compared, not the scheme, because TLS may end before the server. A deployment that rewrites `Host` needs this revisited. This stops other websites from driving the proxy through visitors' browsers. It is not a substitute for rate limiting. A call with the `RestLab-Proxy` header is also refused with `FORBIDDEN_ORIGIN`, because the proxy sent it (§6.5, ADR-036).
3. **Body size.** At most 1 MiB, counted while reading. A larger declared `Content-Length` is refused without reading the body.
4. **Schema.** Re-validate with the shared Zod schema (ADR-006). Client-side validation is never trusted.
5. **Request limits.** The final URL is at most 8,192 characters. At most 50 headers are forwarded, each value at most 8 KiB, and all names and values together at most 16 KiB. A derived `Content-Type` counts; stripped headers (§6.5) do not.
6. **Rate limit.** At most 60 calls in a minute and 10 at once, for all visitors together (ADR-037, §6.7). Calls refused by the checks above do not count.

A request that fails check 3, 4, or 5 gets `INVALID_REQUEST` (400), and one over the rate limit gets `RATE_LIMITED` (429). The limits in check 5 are applied after the call is counted. The values are in `src/server/proxy/limits.ts` (ADR-031).

### 6.4 SSRF controls

Goal: the proxy must not be an unrestricted network relay (`SYSTEM_DESIGN.md` §5.3).

1. **Protocols.** Allow `http` and `https` only.
2. **Ports.** Only 80 and 443, with either scheme. Revisit if non-standard ports prove necessary.
3. **Credentials in URLs.** Reject `user:password@host` forms.
4. **Resolve, then validate.** Resolve the hostname server-side and check every returned address, IPv4 and IPv6, against the blocked ranges below.
5. **Blocked ranges.**
   - Loopback: `127.0.0.0/8`, `::1`
   - Private: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`
   - Link-local: `169.254.0.0/16`, `fe80::/10`. This includes the cloud metadata address `169.254.169.254`.
   - Unspecified and "this network": `0.0.0.0/8`, `::`
   - Carrier-grade NAT: `100.64.0.0/10`
   - Multicast: `224.0.0.0/4`, `ff00::/8`
   - Reserved and special-purpose IPv4: `192.0.0.0/24`, `198.18.0.0/15`, `240.0.0.0/4` (includes broadcast), and the documentation ranges `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, and the deprecated 6to4 relay range `192.88.99.0/24`
   - Special-purpose IPv6: `100::/64` (discard), `100:0:0:1::/64` (dummy prefix), `2001::/23` (IETF protocol assignments, includes Teredo), `2001:db8::/32` and `3fff::/20` (documentation), `5f00::/16` (segment routing), `fec0::/10` (site-local, deprecated)
   - IPv6 forms that carry an IPv4 address, blocked as a whole: `::/96` (IPv4-compatible), `64:ff9b::/96` and `64:ff9b:1::/48` (NAT64), `2002::/16` (6to4), `2001::/32` (Teredo, inside `2001::/23`)
   - IPv4-mapped IPv6 (`::ffff:0:0/96`) is checked as its IPv4 equivalent
   - Hostnames: `localhost`, `*.localhost`, `metadata.google.internal`, `metadata.goog`
   - Anything that is not a plain IP address, including one with a zone identifier
   - The list was compared with the IANA special-purpose address registries of 2025-10-09. Their globally reachable anycast services outside these ranges, such as AS112, are not blocked
6. **Bypass forms.** Normalize hosts before checking so decimal, octal, hex, and shortened IPv4 notations cannot evade the rules. Prefer parsing to an address and checking the address over matching strings.
7. **DNS rebinding.** Validating a name and then letting the HTTP client resolve it again leaves a gap. The connection must be made to the validated address (ADR-030):
   - Upstream requests use `request` from `node:http` / `node:https` with a custom `lookup`. It resolves every address, refuses the request if any is blocked, and passes only validated addresses to the connection, so nothing resolves the name a second time.
   - IP literals never reach `lookup`, so a literal host is validated before the request is made. IPv4-mapped IPv6 literals are checked as their IPv4 equivalent.
   - Over HTTPS, the server name and certificate check use the URL's hostname.
8. **Redirects.** Followed by RestLab, at most 5. The full validation runs again on every `Location` target. The rules follow Fetch (ADR-031):
   - A 301 or 302 after a POST, and a 303 after any method but GET, becomes a GET without the body and its `Content-*` headers. Every other redirect keeps the method and body.
   - A redirect to another origin drops `Authorization`, `Cookie`, and the API key header named in the Auth tab, and later hops do not get them back. Other headers are kept, including an API key header that was only typed on the Headers tab.
   - Raw non-ASCII bytes in `Location` are percent-encoded as they are, so a UTF-8 path stays intact.
   - A redirect without a usable `Location` is returned as the response. Bodies of followed redirects are not read.
9. **Limits.** Enforce the timeout (§3) and response-size limit (§4.4) in the proxy regardless of what the client sends. One timeout covers DNS, every redirect, and the body. A response with more than five content encodings is refused, and so is a switch to another protocol (`101`), both with `UPSTREAM_UNREACHABLE`.
10. **Logging.** One line per call that reaches the handler, with the outcome (`OK` or a failure code) and the requested host, for example `[proxy] TIMEOUT host=api.example.com`. A call refused by the incoming checks has no host. Never log paths, query strings, header values, bodies, or error details.

### 6.5 Header and credential handling

- Forward only user-configured headers. Never forward headers from the incoming request to RestLab (cookies, `Authorization`, `Host`, forwarding headers).
- Strip hop-by-hop headers (`Connection` and every header it names, `Keep-Alive`, `Proxy-Authorization`, `Proxy-Connection`, `TE`, `Trailer`, `Transfer-Encoding`, `Upgrade`) and headers the transport controls (`Accept-Encoding`, `Content-Length`, `Expect`, `Host`, `RestLab-Proxy`).
- The editor warns about stripped headers when the proxy strategy is selected. Both use the list in `src/domain/request/proxy-headers.ts`.
- Repeated headers are combined into one, as Fetch does. A value that Node cannot send, such as one with a control character, gives `INVALID_REQUEST`.
- The transport adds only `Host`, `Connection`, `Accept-Encoding`, `Content-Length`, `User-Agent: RestLab`, and `RestLab-Proxy: 1`. The user's own `User-Agent` replaces the default, and the visitor's is never forwarded. It sends no default `Accept`.
- Upstream `Set-Cookie` is returned only as data inside the envelope, so it has no effect on the RestLab origin.
- The proxy stores nothing about requests. Saved templates live only in the user's browser (ADR-026) and are never sent to the server. The proxy sees a template's request only when the user sends it.
- Users may put credentials on the Auth tab, in header values, and in the URL. The proxy treats them as sensitive in transit and never writes them to logs. Its one log line has the host and the outcome only (§6.4).

### 6.6 Private and local APIs

The proxy blocks private and loopback destinations by design. A user who wants to call an API on `localhost` or an internal network must use browser-direct execution, subject to that API's CORS policy. The UI explains this when the proxy returns `DESTINATION_BLOCKED`.

### 6.7 Abuse and deployment considerations

The proxy is meant for people who run RestLab on their own computer (`README.md`, Install).

**On Vercel** the proxy is always off, because Vercel's acceptable use policy prohibits proxies (ADR-039). `next.config.ts` decides this at build time from the `VERCEL` variable, and `src/execution/proxy-availability.ts` reads the result. After a first deployment, check that `POST /api/execute` answers with `PROXY_UNAVAILABLE`.

**On any other server that others can reach** the proxy is on. Before making it public:

1. Check that the host's terms allow a proxy.
2. Add a rate limit per IP address in front of `/api/execute`. The proxy's own limit counts in memory, so each server instance has its own, and all visitors share it. The client shows a 429 from the host as `RATE_LIMITED`.
3. Check the host's response size limit. The proxy accepts 5 MB, and images and other binary data grow by a third in the envelope.
4. Check that Cancel ends the upstream call, which needs the host to tell the server when a client disconnects.
5. Check that the server sees the visitor's `Host`, which the origin check needs (§6.3).

## 7. Public API Directory and Samples

- There are no predefined generic presets (ADR-026). Users save their own templates (`REQUIREMENTS.md` FR-03).
- The public API directory (FR-09, ADR-028) lists free APIs, starting with JSONPlaceholder (`https://jsonplaceholder.typicode.com/`) and DummyJSON (`https://dummyjson.com/`) but not limited to them. Each "Try it" sample is data that passes `requestSchema`.
- Samples are chosen to work browser-direct, so they need APIs that allow cross-origin requests and need no key.
- A sample is a starting configuration. "Try it" fills the editor and the user can change anything, including the execution strategy.
- Each entry must be confirmed against the service's current documentation when written, and again when problems are reported. The directory shows the date of the last check. JSONPlaceholder's documentation states that write requests are simulated and not persisted. Do not present a successful `POST` as proof of storage.
- External API availability and behavior are outside RestLab's control (`REQUIREMENTS.md` §6).

## 8. Open Decisions

Tracked in one place: `DECISIONS.md` §5.

## 9. References

- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers (bundled copy: `node_modules/next/dist/docs/01-app/01-getting-started/`)
- MDN Fetch API and forbidden request headers
- MDN `Sec-Fetch-Site`
- Node.js `http.request` options (`lookup`)
- OWASP guidance on Server-Side Request Forgery prevention
