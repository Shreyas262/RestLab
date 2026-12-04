import { describe, expect, test } from "vitest";
import { makeRequest, row } from "@/test/fixtures/requests";
import { prepareRequest } from "../prepare-request";
import type { RequestConfig } from "../schema";
import { toCurl } from "./export-curl";
import { importCurl } from "./import-curl";

const URL = "https://api.example.com/items";
const SHELL_TEXT =
  'it\'s "x" $HOME $(echo no) `echo no` !! \\ \\n %PATH% ; | & > #';

const curlFor = (overrides: Partial<RequestConfig>) =>
  toCurl(prepareRequest(makeRequest(overrides)));

describe("toCurl (FR-10)", () => {
  test("writes the final URL, the enabled headers, and the body", () => {
    expect(
      curlFor({
        method: "PUT",
        params: [row("q", "a b"), row("off", "1", false)],
        headers: [row("X-Key", "1"), row("X-Off", "1", false)],
        body: { type: "json", content: '{\n  "id": 1\n}' },
      }),
    ).toBe(
      [
        `curl --location --request PUT '${URL}?q=a%20b' \\`,
        "  --header 'X-Key: 1' \\",
        "  --header 'Content-Type: application/json' \\",
        "  --data-raw '{",
        '  "id": 1',
        "}'",
      ].join("\n"),
    );
  });

  test("names the method only when curl would choose another", () => {
    const text = { type: "text", content: "x" } as const;
    expect(curlFor({})).not.toContain("--request");
    expect(curlFor({ method: "POST", body: text })).not.toContain("--request");
    expect(curlFor({ method: "POST" })).toContain("--request POST");
    expect(curlFor({ method: "DELETE" })).toContain("--request DELETE");
  });

  test("leaves out the body that a GET request keeps in the editor", () => {
    expect(curlFor({ body: { type: "text", content: "x" } })).toBe(
      `curl --location '${URL}'`,
    );
  });

  test("includes headers that a browser would not send", () => {
    expect(curlFor({ headers: [row("Cookie", "a=b")] })).toContain(
      "--header 'Cookie: a=b'",
    );
  });

  test("sends an empty header instead of removing it", () => {
    expect(curlFor({ headers: [row("X-Empty", "")] })).toContain(
      "--header 'X-Empty;'",
    );
  });

  test("turns off curl's URL patterns when the URL has brackets", () => {
    expect(curlFor({ url: `${URL}?ids=[1-3]` })).toContain("--globoff");
    expect(curlFor({})).not.toContain("--globoff");
  });

  test("a value cannot end its quotes", () => {
    const command = curlFor({ headers: [row("X-Text", SHELL_TEXT)] }) ?? "";
    expect(command).toContain(
      `--header 'X-Text: ${SHELL_TEXT.replace("'", "'\\''")}'`,
    );
  });

  test("writes control characters as escapes, so a terminal does not act on them", () => {
    const command =
      curlFor({
        method: "POST",
        body: { type: "text", content: "a\tb\x1b[31m\x9b'\\\n" },
      }) ?? "";
    expect(command).toContain(
      String.raw`--data-raw $'a\tb\u001b[31m\u009b\'\\\n'`,
    );
  });

  test("refuses a null character in the body", () => {
    expect(
      curlFor({ method: "POST", body: { type: "text", content: "a\0b" } }),
    ).toBeNull();
  });
});

describe("A copied command imports as the same request (FR-10)", () => {
  test.each<[string, Partial<RequestConfig>]>([
    ["GET", {}],
    [
      "parameters and brackets",
      {
        url: `${URL}?q={x,y}&r=[1-3]`,
        params: [row("a[]", "1"), row("b", SHELL_TEXT)],
      },
    ],
    [
      "headers",
      {
        headers: [
          row("X-Text", SHELL_TEXT),
          row("X-Empty", ""),
          row("X-Tab", "a\tb"),
          row("X'q", "1"),
          row("X-Tag", "a"),
          row("X-Tag", "é"),
        ],
      },
    ],
    ["POST without a body", { method: "POST" }],
    ["an empty body", { method: "POST", body: { type: "text", content: "" } }],
    [
      "a text body",
      {
        method: "POST",
        body: { type: "text", content: `@file ${SHELL_TEXT}\n\n\tend é 😀` },
      },
    ],
    [
      "a JSON body",
      {
        method: "PATCH",
        body: { type: "json", content: '{\n\t"a": "it\'s \\u00e9"\n}' },
      },
    ],
    [
      "a JSON body with its own type",
      {
        method: "DELETE",
        headers: [row("content-type", "application/merge-patch+json")],
        body: { type: "json", content: "[1]" },
      },
    ],
  ])("%s", (_name, overrides) => {
    const prepared = prepareRequest(makeRequest(overrides));
    const result = importCurl(toCurl(prepared) ?? "");
    if (!result.ok) throw new Error(result.message);

    expect(result.notes).toEqual([]);
    expect(prepareRequest(makeRequest(result.request))).toEqual(prepared);
  });
});
