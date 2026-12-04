import { describe, expect, test } from "vitest";
import { makeRequest, row } from "@/test/fixtures/requests";
import { prepareRequest } from "../prepare-request";
import { requestSchema } from "../schema";
import { toCurl } from "./export-curl";
import { importCurl, looksLikeCurl } from "./import-curl";

const URL = "https://api.example.com/items";

function imported(command: string) {
  const result = importCurl(command);
  if (!result.ok) throw new Error(`Refused: ${result.message}`);
  return result;
}

/** The request of a command that must import without a note. */
function requestOf(command: string) {
  const { request, notes } = imported(command);
  expect(notes).toEqual([]);
  return request;
}

function refusal(command: string): string {
  const result = importCurl(command);
  if (result.ok) throw new Error("The command was not refused.");
  return result.message;
}

const headersOf = (command: string) =>
  requestOf(command).headers.map(({ key, value }) => `${key}: ${value}`);

describe("looksLikeCurl (FR-10)", () => {
  test.each([
    `curl ${URL}`,
    `  curl.exe ${URL}`,
    `$ curl ${URL}`,
    "curl\n-X GET",
  ])("accepts %j", (text) => {
    expect(looksLikeCurl(text)).toBe(true);
  });

  test.each(["", "curl", URL, "curly braces", "https://curl.se/docs"])(
    "leaves %j alone",
    (text) => {
      expect(looksLikeCurl(text)).toBe(false);
    },
  );
});

describe("importCurl: method, URL, and body (FR-10)", () => {
  test("a plain command is a GET request, and the URL stays as written", () => {
    expect(requestOf(`curl '${URL}?q=a%20b&tag=x&tag=y'`)).toEqual({
      url: `${URL}?q=a%20b&tag=x&tag=y`,
      method: "GET",
      params: [],
      auth: { type: "none" },
      headers: [],
      body: { type: "none", content: "" },
    });
  });

  test.each([
    `curl -X PUT ${URL}`,
    `curl -XPUT ${URL}`,
    `curl -sSLXPUT ${URL}`,
    `curl --request put --url ${URL}`,
    `curl --request=PUT --url=${URL}`,
    `$ curl.exe -X PUT -- ${URL}`,
  ])("reads the method in %j", (command) => {
    const request = requestOf(command);
    expect(request.method).toBe("PUT");
    expect(request.url).toBe(URL);
  });

  test("data makes it a POST form, joined with &", () => {
    const request = requestOf(
      `curl ${URL} -d a=1 --data-raw '@b' --data-binary c`,
    );
    expect(request.method).toBe("POST");
    expect(request.body).toEqual({ type: "text", content: "a=1&@b&c" });
    expect(request.headers).toEqual([
      row("Content-Type", "application/x-www-form-urlencoded"),
    ]);
  });

  test("valid JSON with a JSON type is a JSON body, without a row for the type RestLab adds", () => {
    const request = requestOf(
      `curl ${URL} -H 'Content-Type: application/json' -d '{"id": 1}'`,
    );
    expect(request.body).toEqual({ type: "json", content: '{"id": 1}' });
    expect(request.headers).toEqual([]);
  });

  test("another JSON type keeps its row", () => {
    const request = requestOf(
      `curl -X PATCH ${URL} -H 'content-type: application/merge-patch+json' -d '{}'`,
    );
    expect(request.body.type).toBe("json");
    expect(request.headers).toEqual([
      row("content-type", "application/merge-patch+json"),
    ]);
  });

  test("invalid JSON is kept as text, so it can still be sent", () => {
    const request = requestOf(
      `curl ${URL} -H 'Content-Type: application/json' -d '{oops'`,
    );
    expect(request.body).toEqual({ type: "text", content: "{oops" });
    expect(request.headers).toEqual([row("Content-Type", "application/json")]);
  });

  test("--json sets the type and Accept, and repeated parts are joined without &", () => {
    const request = requestOf(`curl ${URL} --json '{"a":' --json '1}'`);
    expect(request.body).toEqual({ type: "json", content: '{"a":1}' });
    expect(request.headers).toEqual([row("Accept", "application/json")]);
  });

  test("--data-urlencode encodes the content only, as curl does", () => {
    expect(
      requestOf(
        `curl ${URL} --data-urlencode "q=a b&c/é~*(!)'" --data-urlencode 'x y' --data-urlencode '=p=q'`,
      ).body.content,
    ).toBe("q=a+b%26c%2F%C3%A9~%2A%28%21%29%27&x+y&p%3Dq");
  });

  test.each([
    [`curl -G ${URL} -d a=1 --data-urlencode 'b=x y'`, "?a=1&b=x+y"],
    [`curl -G '${URL}?z=0' -d a=1`, "?z=0&a=1"],
    [`curl -G '${URL}?' -d a=1`, "?a=1"],
    [
      `curl '${URL}#top' --url-query 'q=a b' --url-query +r=%20`,
      "?q=a+b&r=%20#top",
    ],
  ])("puts data into the URL: %j", (command, ending) => {
    const request = requestOf(command);
    expect(request.url).toBe(URL + ending);
    expect(request.method).toBe("GET");
    expect(request.body.type).toBe("none");
  });

  test("adds the scheme curl assumes, but not before a variable", () => {
    expect(requestOf("curl localhost:3000/a").url).toBe(
      "http://localhost:3000/a",
    );
    expect(imported("curl $BASE_URL/a").request.url).toBe("$BASE_URL/a");
  });

  test("keeps placeholders in braces and an unquoted & in the URL", () => {
    expect(requestOf(`curl ${URL}/{id}?a=1&b=2`).url).toBe(
      `${URL}/{id}?a=1&b=2`,
    );
  });
});

describe("importCurl: headers and credentials (FR-10)", () => {
  test("keeps order and duplicates, and leaves out removed headers", () => {
    expect(
      headersOf(
        `curl ${URL} -H 'X-Tag: a' -H 'X-Tag:b' -H 'Accept:' -H 'X-Empty;' -H 'X-Url: http://a:1/'`,
      ),
    ).toEqual(["X-Tag: a", "X-Tag: b", "X-Empty: ", "X-Url: http://a:1/"]);
  });

  test("turns options into the headers curl sends", () => {
    expect(
      headersOf(
        `curl ${URL} -A agent -e 'https://ref.example/;auto' -b a=1 -b 'b=2'`,
      ),
    ).toEqual([
      "User-Agent: agent",
      "Referer: https://ref.example/",
      "Cookie: a=1; b=2",
    ]);
  });

  test.each([
    [`curl ${URL} -u 'me:p@ss:w'`, `Basic ${btoa("me:p@ss:w")}`],
    ["curl https://me:p%40w@api.example.com/items", `Basic ${btoa("me:p@w")}`],
    [
      "curl https://u:v@api.example.com/items -u me:pw",
      `Basic ${btoa("me:pw")}`,
    ],
    [`curl ${URL} -u me:pw --oauth2-bearer tok`, "Bearer tok"],
    [`curl ${URL} -u me:pw -H 'authorization: Bearer mine'`, "Bearer mine"],
    [`curl ${URL} -H 'Authorization: Basic bWU6cHc='`, "Basic bWU6cHc="],
  ])("fills the Auth tab, and no header row, from %j", (command, value) => {
    const request = requestOf(command);
    expect(request.url).toBe(URL);
    expect(request.headers).toEqual([]);
    expect(prepareRequest(makeRequest(request)).headers).toEqual([
      ["Authorization", value],
    ]);
  });

  test.each([
    [`curl ${URL} -u me:pw -H 'authorization: Mine'`, ["Mine"]],
    [`curl ${URL} -H 'Authorization: bearer tok'`, ["bearer tok"]],
    [`curl ${URL} -u :`, ["Basic Og=="]],
    [
      `curl ${URL} -H 'Authorization: Bearer a' -H 'Authorization: Bearer b'`,
      ["Bearer a", "Bearer b"],
    ],
  ])(
    "keeps the header rows that the Auth tab would change in %j",
    (command, values) => {
      const request = requestOf(command);
      expect(request.auth).toEqual({ type: "none" });
      expect(request.headers.map((header) => header.value)).toEqual(values);
    },
  );

  test("does not take other headers or parameters for an API key", () => {
    const request = requestOf(`curl '${URL}?api_key=k' -H 'X-API-Key: k'`);
    expect(request.auth).toEqual({ type: "none" });
    expect(request.headers).toEqual([row("X-API-Key", "k")]);
  });

  test("a copied command brings the Auth tab back", () => {
    const auth = { type: "basic", username: "mé", password: "p'w" } as const;
    const command = toCurl(prepareRequest(makeRequest({ auth }))) ?? "";
    expect(command).toContain("--header 'Authorization: Basic ");
    expect(requestOf(command)).toMatchObject({ auth, headers: [] });
  });

  test("a user name without a password is told, because curl would ask for it", () => {
    const { request, notes } = imported(`curl ${URL} -u me`);
    expect(request.auth).toEqual({
      type: "basic",
      username: "me",
      password: "",
    });
    expect(notes).toHaveLength(1);
  });
});

describe("importCurl: notes (FR-10)", () => {
  test("skips output options and what RestLab does anyway", () => {
    requestOf(
      `curl -sSfviL# --compressed --no-progress-meter -N -o out.json -w '%{http_code}' -g ${URL}`,
    );
  });

  test("names each connection option it leaves out once, and never its value", () => {
    const { notes } = imported(
      `curl -k --max-time 5 -x http://me:secret@proxy:8080 -k --http2 ${URL}`,
    );
    expect(notes).toEqual([
      "Left out, because RestLab has no such setting: -k, --max-time, -x, --http2.",
    ]);
  });

  test.each([
    ['"Authorization: Bearer $TOKEN"', "$TOKEN"],
    ['"Authorization: Bearer ${API_KEY}"', "${API_KEY}"],
    ['"Authorization: Bearer $(cat "my token")"', "$(…)"],
    ['"Authorization: Bearer `cat token`"', "$(…)"],
  ])("keeps the shell variable in %s as text", (header, named) => {
    const { request, notes } = imported(`curl ${URL} -H ${header}`);
    expect(prepareRequest(makeRequest(request)).headers).toEqual([
      ["Authorization", header.slice('"Authorization: '.length, -1)],
    ]);
    expect(notes).toEqual([
      `RestLab doesn't fill in shell variables or commands. Replace ${named} with its value.`,
    ]);
  });

  test("a dollar sign in single quotes is just text", () => {
    expect(
      requestOf(`curl ${URL} -H 'X-Price: $TOKEN'`).headers[0]?.value,
    ).toBe("$TOKEN");
  });

  test.each([
    `curl ${URL} | jq .`,
    `curl ${URL} > out.json`,
    `curl ${URL} 2>/dev/null`,
    `curl ${URL} && echo done`,
    `curl ${URL}; echo done`,
    `curl ${URL}\n\n{"id": 1}`,
  ])("reads only the command in %j", (command) => {
    const { request, notes } = imported(command);
    expect(request.url).toBe(URL);
    expect(notes).toEqual([
      "Only the first command was read. The rest was left out.",
    ]);
  });

  test("says that a GET request does not send its body", () => {
    const { request, notes } = imported(
      `curl -X GET ${URL} -H 'Content-Type: application/json' -d '{}'`,
    );
    expect(request.method).toBe("GET");
    expect(request.body).toEqual({ type: "json", content: "{}" });
    expect(notes[0]).toContain("not sent");
  });

  test("says that CRLF in a body became LF", () => {
    const { request, notes } = imported(
      `curl ${URL} -H 'Content-Type: text/plain' --data-raw $'a\\r\\nb'`,
    );
    expect(request.body.content).toBe("a\nb");
    expect(notes[0]).toContain("CRLF");
  });

  test("says that a body always gets a Content-Type, and that a broken header was left out", () => {
    expect(imported(`curl ${URL} -d x -H 'Content-Type:'`).notes).toHaveLength(
      1,
    );
    expect(imported(`curl ${URL} -H Accept`).notes).toHaveLength(1);
  });
});

describe("importCurl: refusals (FR-10)", () => {
  test.each([
    ["", "starts with curl"],
    ["wget https://example.com", "starts with curl"],
    ["curl -s", "no URL"],
    [`curl ${URL} https://other.example`, "more than one URL"],
    [`curl ${URL} -H Accept: text/html`, "more than one URL"],
    [`curl ${URL} -H 'Accept: x`, "never closed"],
    [`curl ${URL} -H "Accept: x`, "never closed"],
    [`curl ${URL} -d $'x`, "never closed"],
    [`curl ^"${URL}`, "never closed"],
    [`curl ${URL} -H`, "-H needs a value"],
    [`curl ${URL} -X HEAD`, "GET, POST, PUT, PATCH, DELETE"],
    [`curl -I ${URL}`, "-I sends a HEAD request"],
    [`curl ${URL} -F file=@a.png`, "-F sends a multipart form"],
    [`curl ${URL} --form-string a=b`, "--form-string sends a multipart form"],
    [`curl ${URL} -T a.txt`, "-T needs a file"],
    [`curl ${URL} -d @body.json`, "-d reads a file"],
    [`curl ${URL} --json @-`, "--json reads a file"],
    [`curl ${URL} --data-urlencode name@file`, "--data-urlencode reads a file"],
    [`curl ${URL} -b cookies.txt`, "-b reads a file"],
    [`curl ${URL} -H @headers.txt`, "-H reads a file"],
    [`curl ${URL} --digest -u a:b`, "--digest uses a kind of login"],
    [`curl ${URL} -r 0-99`, "-r adds a header"],
    [`curl ${URL} --next ${URL}`, "--next starts a second request"],
    [`curl ${URL} --made-up`, "doesn't know the option --made-up"],
    [`curl ${URL} -s@`, "doesn't know the option -@"],
    [`curl ${URL} -H $'X: a\\nb'`, "line break"],
  ])("refuses %j", (command, part) => {
    expect(refusal(command)).toContain(part);
  });

  test("a message never repeats a value", () => {
    for (const command of [
      `curl ${URL} --made-up=hunter2`,
      `curl ${URL} -d @hunter2`,
      `curl ${URL} -X hunter2`,
      `curl ${URL} Bearer hunter2`,
      `curl ${URL} -F pw=hunter2`,
    ]) {
      expect(refusal(command)).not.toContain("hunter2");
    }
  });
});

describe("importCurl: commands as other tools write them (FR-10)", () => {
  const expected = {
    url: `${URL}?a=1&b=%20`,
    method: "POST",
    body: { type: "json", content: '{"name":"it\'s","note":"a & b ^ \\\\"}' },
  };

  test("Chrome, bash", () => {
    const request = requestOf(
      [
        `curl '${URL}?a=1&b=%20' \\`,
        "  -H 'accept: */*' \\",
        "  -H 'content-type: application/json' \\",
        "  -b 'session=abc; theme=dark' \\",
        String.raw`  --data-raw $'{"name":"it\'s","note":"a & b ^ \\\\"}'`,
      ].join("\n"),
    );
    expect(request).toMatchObject(expected);
    expect(request.headers).toEqual([
      row("accept", "*/*"),
      row("Cookie", "session=abc; theme=dark"),
    ]);
  });

  test.each(["\n", "\r\n"])("Chrome, cmd, with %j line ends", (lineEnd) => {
    const request = requestOf(
      [
        `curl ^"${URL}?a=1^&b=^%^20^" ^`,
        '  -H ^"accept: */*^" ^',
        '  -H ^"content-type: application/json^" ^',
        String.raw`  --data-raw ^"^{^\^"name^\^":^\^"it's^\^",^\^"note^\^":^\^"a ^& b ^^ ^\^\^\^\^\^"^}^"`,
      ].join(lineEnd),
    );
    expect(request).toMatchObject(expected);
    expect(request.headers).toEqual([row("accept", "*/*")]);
  });

  test("cmd: a line break in a body, plain quotes, and a variable", () => {
    expect(
      requestOf(
        `curl ^"${URL}^" -H ^"content-type: text/plain^" --data-raw ^"one^\n\ntwo^"`,
      ).body,
    ).toEqual({ type: "text", content: "one\ntwo" });

    const { request, notes } = imported(
      `curl "${URL}" ^\n  -H "X-Key: %API_KEY%" ^\n  -H "X-Say: ""hi"" \\\\server\\x"`,
    );
    expect(request.headers).toEqual([
      row("X-Key", "%API_KEY%"),
      row("X-Say", '"hi" \\\\server\\x'),
    ]);
    expect(notes[0]).toContain("%API_KEY%");
  });

  test("Firefox and Postman", () => {
    expect(
      requestOf(
        `curl '${URL}' --compressed -X POST -H 'User-Agent: Mozilla/5.0' -H 'Content-Type: text/plain' --data-raw 'hi'`,
      ),
    ).toMatchObject({
      method: "POST",
      headers: [row("User-Agent", "Mozilla/5.0")],
      body: { type: "text", content: "hi" },
    });
    expect(
      requestOf(
        `curl --location --request DELETE '${URL}' \\\n--header 'X-Key: 1' \\\n--data ''`,
      ),
    ).toMatchObject({ method: "DELETE", url: URL });
  });

  test("bash escapes: bytes, code points, and line continuations in double quotes", () => {
    expect(
      requestOf(
        String.raw`curl ${URL} -H 'Content-Type: text/plain' -d $'\xc3\xa9 \303\251 \U1F600 \t\e\q'`,
      ).body.content,
    ).toBe("é é 😀 \t\x1b\\q");
    expect(
      requestOf(`curl ${URL} -H "X-A: one \\\ntwo \\"q\\" \\x" # a comment`)
        .headers[0]?.value,
    ).toBe('one two "q" \\x');
  });

  test("the imported request passes validation and can be sent", () => {
    const { request } = imported(`curl ${URL} --json '{"a":1}' -u me:pw`);
    const parsed = requestSchema.parse(makeRequest(request));
    expect(prepareRequest(parsed).headers.map(([name]) => name)).toEqual([
      "Accept",
      "Authorization",
      "Content-Type",
    ]);
  });

  test("a long body is read without trouble", () => {
    const body = `"${"é\\n".repeat(300_000)}"`;
    const request = requestOf(
      `curl ${URL} -H 'Content-Type: application/json' -d '${body}'`,
    );
    expect(request.body).toEqual({ type: "json", content: body });
  });
});
