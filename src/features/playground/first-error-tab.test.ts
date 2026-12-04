import type { FieldErrors } from "react-hook-form";
import { describe, expect, test } from "vitest";
import type { RequestConfig } from "@/domain/request/schema";
import {
  firstErrorMessage,
  isRequestTab,
  tabToShowForErrors,
} from "./first-error-tab";

const headerError: FieldErrors<RequestConfig> = {
  headers: [{ key: { type: "custom", message: "bad name" } }],
};
const bodyError: FieldErrors<RequestConfig> = {
  body: { content: { type: "custom", message: "bad JSON" } },
};

describe("firstErrorMessage (FR-06, NFR-06)", () => {
  const problem = (message: string) => ({ type: "custom", message });

  test("goes through URL, authentication, headers, and body in that order", () => {
    const body = { content: problem("body") };
    // Rows without an error are holes in the array.
    const headers = [undefined, { value: problem("value") }];

    // Which fields have errors depends on the type, which FieldErrors can't express.
    const auth = {
      value: problem("key"),
    } as FieldErrors<RequestConfig>["auth"];

    expect(
      firstErrorMessage({ url: problem("url"), auth, headers, body }),
    ).toBe("url");
    expect(firstErrorMessage({ auth, headers, body })).toBe("key");
    expect(firstErrorMessage({ headers, body })).toBe("value");
    expect(firstErrorMessage({ body })).toBe("body");
    expect(firstErrorMessage({})).toBeUndefined();
  });
});

describe("tabToShowForErrors (FR-01)", () => {
  test("keeps the active tab when there are no tab errors", () => {
    const urlOnly: FieldErrors<RequestConfig> = {
      url: { type: "custom", message: "Enter a URL." },
    };
    expect(tabToShowForErrors({}, "body")).toBe("body");
    expect(tabToShowForErrors(urlOnly, "headers")).toBe("headers");
  });

  test("keeps the active tab when it has an error", () => {
    expect(tabToShowForErrors({ ...headerError, ...bodyError }, "body")).toBe(
      "body",
    );
  });

  test("moves to the first tab with an error, in tab order", () => {
    expect(tabToShowForErrors(bodyError, "params")).toBe("body");
    expect(tabToShowForErrors({ ...bodyError, ...headerError }, "params")).toBe(
      "headers",
    );
  });
});

test("isRequestTab accepts only known tabs (FR-01)", () => {
  expect(isRequestTab("headers")).toBe(true);
  expect(isRequestTab("cookies")).toBe(false);
});
