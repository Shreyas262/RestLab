import { describe, expect, test } from "vitest";
import { isForbiddenRequestHeader } from "@/domain/request/forbidden-headers";
import {
  isValidHeaderName,
  isValidHeaderValue,
} from "@/domain/request/header-rules";
import { proxyHeaderFilter } from "@/domain/request/proxy-headers";
import { COMMON_HEADERS, exampleValueFor } from "./common-headers";

function valueOf(header: (typeof COMMON_HEADERS)[number]): string {
  return "value" in header ? header.value : header.example;
}

describe("Common headers (FR-01)", () => {
  test.each(COMMON_HEADERS)("$name is a valid header", (header) => {
    expect(isValidHeaderName(header.name)).toBe(true);
    expect(isValidHeaderValue(valueOf(header))).toBe(true);
  });

  test.each(COMMON_HEADERS)(
    "$name is sent by browsers and by the proxy",
    (header) => {
      expect(isForbiddenRequestHeader(header.name, valueOf(header))).toBe(
        false,
      );
      const dropped = proxyHeaderFilter([[header.name, valueOf(header)]]);
      expect(dropped(header.name)).toBe(false);
    },
  );

  test("names are unique and leave Authorization to the Auth tab", () => {
    const names = COMMON_HEADERS.map(({ name }) => name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    expect(names).not.toContain("authorization");
  });

  test("the example follows the name, ignoring case and spaces", () => {
    expect(exampleValueFor(" if-none-match ")).toBe('"33a64df5"');
    expect(exampleValueFor("Accept")).toBeUndefined();
    expect(exampleValueFor("X-Custom")).toBeUndefined();
  });
});
