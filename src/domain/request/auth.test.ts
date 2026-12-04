import { describe, expect, test } from "vitest";
import { makeRequest, row } from "@/test/fixtures/requests";
import { authFromHeader, checkAuth, credentialOf, emptyAuth } from "./auth";
import { prepareRequest } from "./prepare-request";
import { AUTH_TYPES, type RequestAuth } from "./schema";
import { validateRequest } from "./validate";

const bearer = (token: string): RequestAuth => ({ type: "bearer", token });
const basic = (username: string, password: string): RequestAuth => ({
  type: "basic",
  username,
  password,
});
const apiKey = (
  placement: "header" | "query",
  name: string,
  value: string,
): RequestAuth => ({ type: "apiKey", placement, name, value });

describe("What authentication sends (FR-12)", () => {
  test("none adds nothing", () => {
    expect(prepareRequest(makeRequest())).toMatchObject({
      url: "https://api.example.com/items",
      headers: [],
    });
  });

  test.each([
    [bearer(" tok.en-1 "), "Bearer tok.en-1"],
    // The example in RFC 7617 §2.
    [basic("Aladdin", "open sesame"), "Basic QWxhZGRpbjpvcGVuIHNlc2FtZQ=="],
    // The UTF-8 example in RFC 7617 §2.1.
    [basic("test", "123£"), "Basic dGVzdDoxMjPCow=="],
    [basic("", " key "), `Basic ${btoa(": key ")}`],
  ])("%j becomes an Authorization header", (auth, value) => {
    expect(prepareRequest(makeRequest({ auth })).headers).toEqual([
      ["Authorization", value],
    ]);
  });

  test("an API key goes into the chosen header, without spaces around it", () => {
    const auth = apiKey("header", " X-Key ", " k1 ");
    expect(
      prepareRequest(makeRequest({ auth, headers: [row("Accept", "*/*")] }))
        .headers,
    ).toEqual([
      ["Accept", "*/*"],
      ["X-Key", "k1"],
    ]);
  });

  test("an API key in the URL comes after the parameters, encoded", () => {
    const { url, headers } = prepareRequest(
      makeRequest({
        url: "https://api.example.com/items?a=1",
        params: [row("b", "2")],
        auth: apiKey("query", "api key", "k&1=é"),
      }),
    );
    expect(url).toBe(
      "https://api.example.com/items?a=1&b=2&api%20key=k%261%3D%C3%A9",
    );
    expect(headers).toEqual([]);
  });
});

describe("A credential that is also set by hand (FR-12)", () => {
  test("the header row wins, whatever its case", () => {
    const { headers } = prepareRequest(
      makeRequest({
        auth: bearer("tok"),
        headers: [row(" authorization ", "Mine")],
      }),
    );
    expect(headers).toEqual([["authorization", "Mine"]]);
  });

  test.each([
    ["a row", { params: [row("key", "mine")] }],
    ["the URL", { url: "https://api.example.com/items?key=mine" }],
  ])("the parameter in %s wins", (_where, overrides) => {
    const { url } = prepareRequest(
      makeRequest({ ...overrides, auth: apiKey("query", "key", "other") }),
    );
    expect(url).toBe("https://api.example.com/items?key=mine");
  });

  test("a row that is switched off does not count", () => {
    const headers = [row("Authorization", "Mine", false)];
    expect(
      prepareRequest(makeRequest({ auth: bearer("tok"), headers })).headers,
    ).toEqual([["Authorization", "Bearer tok"]]);

    const params = [row("key", "mine", false)];
    expect(
      prepareRequest(makeRequest({ auth: apiKey("query", "key", "k"), params }))
        .url,
    ).toBe("https://api.example.com/items?key=k");
  });
});

describe("Validation of authentication (FR-12, FR-06)", () => {
  test.each([
    [bearer("  "), "auth.token"],
    [bearer("Bearer secret"), "auth.token"],
    [bearer("secrét"), "auth.token"],
    [basic("", ""), "auth.username"],
    [basic("secret:", "b"), "auth.username"],
    [apiKey("header", " ", "secret"), "auth.name"],
    [apiKey("header", "secret name", "secret"), "auth.name"],
    [apiKey("header", "X-Key", " "), "auth.value"],
    [apiKey("header", "X-Key", "secret 😀"), "auth.value"],
    [apiKey("query", "", "secret"), "auth.name"],
    [apiKey("query", "key", ""), "auth.value"],
  ])("refuses %j and does not repeat it", (auth, path) => {
    const result = validateRequest(makeRequest({ auth }));
    expect(result).toMatchObject({ ok: false, issues: [{ path }] });
    expect(JSON.stringify(result)).not.toMatch(/secr/);
  });

  test.each([
    bearer(" tok "),
    basic("me", ""),
    basic("", "pw:with:colons"),
    apiKey("query", "any name", "😀"),
  ])("accepts %j", (auth) => {
    expect(validateRequest(makeRequest({ auth })).ok).toBe(true);
  });

  test.each([
    undefined,
    { type: "digest" },
    { type: "bearer" },
    { type: "apiKey", placement: "cookie", name: "a", value: "b" },
  ])("refuses the unknown shape %j", (auth) => {
    expect(validateRequest({ ...makeRequest(), auth }).ok).toBe(false);
  });

  test("drops the fields of other types", () => {
    const auth = { type: "none", token: "secret" };
    expect(validateRequest({ ...makeRequest(), auth })).toEqual({
      ok: true,
      request: makeRequest(),
    });
  });
});

test("every type starts empty, and all but none need something (FR-12)", () => {
  for (const type of AUTH_TYPES) {
    expect(emptyAuth(type).type).toBe(type);
    expect(checkAuth(emptyAuth(type)).length > 0).toBe(type !== "none");
  }
});

describe("authFromHeader (FR-12, FR-10)", () => {
  test.each([
    bearer("tok"),
    bearer("$TOKEN"),
    basic("me", "p:w"),
    basic("", "kéy"),
  ])("reads %j back from its header", (auth) => {
    expect(authFromHeader(credentialOf(auth)?.value ?? "")).toEqual(auth);
  });

  test.each([
    ["nothing", ""],
    ["another scheme", "Digest username=x"],
    ["a scheme alone", "Bearer"],
    ["a scheme in other case", "bearer tok"],
    ["a second space", "Bearer  tok"],
    ["a token with a space", "Bearer a b"],
    ["text that is not base64", "Basic me:pw"],
    ["base64 that would be written differently", "Basic bWU6cHc"],
    ["credentials without a colon", `Basic ${btoa("me")}`],
    ["empty credentials", `Basic ${btoa(":")}`],
    ["credentials that are not UTF-8", `Basic ${btoa("me:\xe9")}`],
    ["a byte order mark", `Basic ${btoa("\xef\xbb\xbfme:pw")}`],
    ["a line break in the password", `Basic ${btoa("me:p\nw")}`],
  ])("leaves %s alone", (_what, value) => {
    expect(authFromHeader(value)).toBeNull();
  });
});
