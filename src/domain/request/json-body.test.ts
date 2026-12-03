import { describe, expect, test } from "vitest";
import { checkJsonBody, formatJsonBody } from "./json-body";

describe("checkJsonBody (FR-02)", () => {
  test("accepts valid JSON", () => {
    expect(checkJsonBody('{"a":1}')).toBeNull();
  });

  test.each(["", "{", "{'a':1}"])("says what is wrong with %j", (content) => {
    expect(checkJsonBody(content)).toMatch(/^The body is not valid JSON\. ./);
  });
});

describe("formatJsonBody (FR-02)", () => {
  test("indents and changes no value", () => {
    expect(
      formatJsonBody('{"id":12345678901234567890,"price":1.0,"tags":["a"]}'),
    ).toEqual({
      ok: true,
      content:
        '{\n  "id": 12345678901234567890,\n  "price": 1.0,\n  "tags": [\n    "a"\n  ]\n}',
    });
  });

  test("reports invalid JSON instead of changing it", () => {
    expect(formatJsonBody('{"a":}')).toMatchObject({ ok: false });
  });

  test("gives up on extreme nesting", () => {
    const nested = "[".repeat(5_000) + "]".repeat(5_000);
    expect(formatJsonBody(nested)).toEqual({
      ok: false,
      message: "The body is nested too deeply to format.",
    });
  });
});
