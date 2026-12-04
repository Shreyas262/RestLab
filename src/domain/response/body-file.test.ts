import { describe, expect, test } from "vitest";
import { makeResponse } from "@/test/fixtures/responses";
import { bodyFile } from "./body-file";
import type { NormalizedResponse } from "./model";

const nameOf = (
  contentType: string | null,
  bodyClass: NormalizedResponse["bodyClass"],
) => bodyFile(makeResponse({ contentType, bodyClass, rawBody: "x" }))?.name;

describe("bodyFile (FR-05)", () => {
  test.each([
    ["application/json; charset=utf-8", "json", "response.json"],
    ["application/problem+json", "json", "response.json"],
    ["text/html", "text", "response.html"],
    ["text/csv", "text", "response.csv"],
    ["image/svg+xml", "text", "response.svg"],
    ["application/atom+xml", "text", "response.xml"],
    ["text/x-unknown", "text", "response.txt"],
    [null, "text", "response.txt"],
    ["image/jpeg", "image", "response.jpg"],
    ["APPLICATION/PDF", "binary", "response.pdf"],
    ["application/x-zip-compressed", "binary", "response.zip"],
    ["application/octet-stream", "binary", "response.bin"],
    [null, "binary", "response.bin"],
  ] as const)("names %s (%s) %s", (contentType, bodyClass, name) => {
    expect(nameOf(contentType, bodyClass)).toBe(name);
  });

  test("the server cannot choose the name", () => {
    const file = bodyFile(
      makeResponse({
        bodyClass: "binary",
        contentType: "application/pdf",
        headers: [
          {
            name: "content-disposition",
            value: 'attachment; filename="setup.exe"',
          },
        ],
        bodyBase64: "AAEC",
      }),
    );
    expect(file?.name).toBe("response.pdf");
  });

  test("holds JSON as received, not as formatted", () => {
    const rawBody = '{"id":12345678901234567890 ,"a":1}';
    expect(
      bodyFile(
        makeResponse({
          bodyClass: "json",
          contentType: "application/json",
          rawBody,
        }),
      )?.content,
    ).toBe(rawBody);
  });

  test("holds exactly the bytes of a body without text", () => {
    expect(
      bodyFile(makeResponse({ bodyClass: "binary", bodyBase64: "AP8B" }))
        ?.content,
    ).toEqual(new Uint8Array([0, 255, 1]));
  });

  test("there is no file for an empty body", () => {
    expect(bodyFile(makeResponse())).toBeNull();
  });
});
