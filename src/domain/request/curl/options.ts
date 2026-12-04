/** Options the import turns into a part of the request. */
export type UsedOption =
  | "cookie"
  | "data"
  | "data-raw"
  | "data-urlencode"
  | "get"
  | "header"
  | "json"
  | "oauth2-bearer"
  | "referer"
  | "request"
  | "url"
  | "url-query"
  | "user"
  | "user-agent";

/**
 * What the import does with an option:
 * - `skip`: it only changes curl's output, or RestLab does it anyway.
 * - `note`: it changes how curl connects. It is left out, and the user is told.
 * - `refuse`: without it, the request would be a different one.
 */
export type OptionUse =
  | { kind: "use"; as: UsedOption }
  | { kind: "skip" }
  | { kind: "note" }
  | { kind: "refuse"; reason: string };

export interface CurlOption {
  takesValue: boolean;
  use: OptionUse;
}

const SKIP: OptionUse = { kind: "skip" };
const NOTE: OptionUse = { kind: "note" };

const OPTIONS = new Map<string, CurlOption>();

function add(takesValue: boolean, use: OptionUse, names: string) {
  for (const name of names.trim().split(/\s+/)) {
    OPTIONS.set(name, { takesValue, use });
  }
}

function addUsed(as: UsedOption, takesValue = true, names: string = as) {
  add(takesValue, { kind: "use", as }, names);
}

function addRefused(reason: string, takesValue: boolean, names: string) {
  add(takesValue, { kind: "refuse", reason }, names);
}

// From `curl --help all`, 8.18. Options for FTP, mail, and SSH are missing on purpose and count as unknown.
addUsed("cookie");
addUsed("data", true, "data data-ascii data-binary");
addUsed("data-raw");
addUsed("data-urlencode");
addUsed("get", false);
addUsed("header");
addUsed("json");
addUsed("oauth2-bearer");
addUsed("referer");
addUsed("request");
addUsed("url");
addUsed("url-query");
addUsed("user");
addUsed("user-agent");

add(
  false,
  SKIP,
  `basic buffer clobber compressed create-dirs disable fail fail-early
  fail-with-body follow globoff include junk-session-cookies location
  out-null parallel parallel-immediate progress-bar progress-meter raw
  remote-header-name remote-name remote-name-all remote-time remove-on-error
  show-error show-headers silent skip-existing styled-output
  suppress-connect-headers trace-ids trace-time verbose xattr`,
);
add(
  true,
  SKIP,
  `cookie-jar dump-header etag-save libcurl output output-dir parallel-max
  parallel-max-host stderr trace trace-ascii trace-config write-out`,
);
add(
  false,
  NOTE,
  `alpn ca-native cert-status disallow-username-in-url doh-cert-status
  doh-insecure false-start haproxy-protocol http0.9 http1.0 http1.1 http2
  http2-prior-knowledge http3 http3-only ignore-content-length insecure ipv4
  ipv6 keepalive location-trusted mptcp npn path-as-is post301 post302 post303
  proxy-anyauth proxy-basic proxy-ca-native proxy-digest proxy-http2
  proxy-insecure proxy-negotiate proxy-ntlm proxy-ssl-allow-beast
  proxy-ssl-auto-client-cert proxy-tlsv1 proxytunnel retry-all-errors
  retry-connrefused sessionid socks5-basic socks5-gssapi ssl ssl-allow-beast
  ssl-auto-client-cert ssl-no-revoke ssl-reqd ssl-revoke-best-effort sslv2
  sslv3 tcp-fastopen tcp-nodelay tls-earlydata tlsv1 tlsv1.0 tlsv1.1 tlsv1.2
  tlsv1.3 tr-encoding`,
);
add(
  true,
  NOTE,
  `abstract-unix-socket alt-svc cacert capath cert cert-type ciphers
  connect-timeout connect-to crlfile curves dns-interface dns-ipv4-addr
  dns-ipv6-addr dns-servers doh-url ech engine expect100-timeout
  happy-eyeballs-timeout-ms haproxy-clientip hsts interface ip-tos
  keepalive-cnt keepalive-time key key-type limit-rate local-port max-filesize
  max-redirs max-time noproxy pass pinnedpubkey preproxy proto proto-redir
  proxy proxy-cacert proxy-capath proxy-cert proxy-cert-type proxy-ciphers
  proxy-crlfile proxy-header proxy-key proxy-key-type proxy-pass
  proxy-pinnedpubkey proxy-service-name proxy-tls13-ciphers proxy-tlsauthtype
  proxy-tlspassword proxy-tlsuser proxy-user proxy1.0 rate resolve retry
  retry-delay retry-max-time service-name sigalgs socks4 socks4a socks5
  socks5-gssapi-service socks5-hostname speed-limit speed-time ssl-sessions
  tls-max tls13-ciphers tlsauthtype tlspassword tlsuser unix-socket
  vlan-priority`,
);

const FORM = "sends a multipart form, which RestLab can't build.";
addRefused(FORM, true, "form form-string");
addRefused(FORM, false, "form-escape");
const FILE = "needs a file, and RestLab can't read files.";
addRefused(FILE, true, "config etag-compare netrc-file upload-file");
addRefused(FILE, false, "netrc netrc-optional");
const LOGIN = "uses a kind of login that RestLab doesn't support.";
addRefused(LOGIN, true, "aws-sigv4");
addRefused(LOGIN, false, "anyauth digest negotiate ntlm ntlm-wb");
const HEADER = "adds a header. Write it with -H instead.";
addRefused(HEADER, true, "continue-at range time-cond");
const HEAD = "sends a HEAD request, which RestLab doesn't support.";
addRefused(HEAD, false, "head");
const NEXT = "starts a second request. Import one at a time.";
addRefused(NEXT, false, "next");
const OTHER = "is not supported by RestLab.";
addRefused(OTHER, true, "proto-default request-target variable");

const SHORT_OPTIONS = new Map([
  ["0", "http1.0"],
  ["1", "tlsv1"],
  ["2", "sslv2"],
  ["3", "sslv3"],
  ["4", "ipv4"],
  ["6", "ipv6"],
  [":", "next"],
  ["#", "progress-bar"],
  ["A", "user-agent"],
  ["b", "cookie"],
  ["c", "cookie-jar"],
  ["C", "continue-at"],
  ["d", "data"],
  ["D", "dump-header"],
  ["e", "referer"],
  ["E", "cert"],
  ["f", "fail"],
  ["F", "form"],
  ["g", "globoff"],
  ["G", "get"],
  ["H", "header"],
  ["i", "include"],
  ["I", "head"],
  ["j", "junk-session-cookies"],
  ["J", "remote-header-name"],
  ["k", "insecure"],
  ["K", "config"],
  ["L", "location"],
  ["m", "max-time"],
  ["n", "netrc"],
  // In curl, -N means --no-buffer.
  ["N", "buffer"],
  ["o", "output"],
  ["O", "remote-name"],
  ["p", "proxytunnel"],
  ["q", "disable"],
  ["r", "range"],
  ["R", "remote-time"],
  ["s", "silent"],
  ["S", "show-error"],
  ["T", "upload-file"],
  ["u", "user"],
  ["U", "proxy-user"],
  ["v", "verbose"],
  ["w", "write-out"],
  ["x", "proxy"],
  ["X", "request"],
  ["y", "speed-time"],
  ["Y", "speed-limit"],
  ["z", "time-cond"],
  ["Z", "parallel"],
]);

export function findShortOption(letter: string): CurlOption | undefined {
  return OPTIONS.get(SHORT_OPTIONS.get(letter) ?? "");
}

export function findLongOption(name: string): CurlOption | undefined {
  const option = OPTIONS.get(name);
  if (option || !name.startsWith("no-")) return option;

  // `--no-…` switches a flag off again. Without the flag, nothing is left to carry over.
  const flag = OPTIONS.get(name.slice("no-".length));
  return flag && !flag.takesValue && flag.use.kind !== "use"
    ? { takesValue: false, use: SKIP }
    : undefined;
}
