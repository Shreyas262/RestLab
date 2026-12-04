import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { createProcessingError } from "@/domain/errors/processing-errors";
import { FORMAT_LIMIT_BYTES } from "@/domain/response/display";
import { makeResponse } from "@/test/fixtures/responses";
import { BodyTab } from "./body-tab";

const NO_SEARCH = {
  search: { open: false, query: "" },
  onSearchChange: () => {},
};

const body = () => screen.getByLabelText("Response body");

describe("BodyTab (FR-05, FR-06, NFR-04, NFR-05)", () => {
  test("formats and highlights JSON, keeping values as received", () => {
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "json",
          rawBody: '{"id":12345678901234567890,"ok":true}',
          parsedBody: { id: 12345678901234567890, ok: true },
          sizeBytes: 37,
        })}
      />,
    );

    expect(body().textContent).toBe(
      '{\n  "id": 12345678901234567890,\n  "ok": true\n}',
    );
    const key = body().querySelector('[data-token="key"]');
    expect(key?.textContent).toBe('"id"');
    expect(body().querySelector('[data-token="boolean"]')?.textContent).toBe(
      "true",
    );
  });

  test("another number of JSON tokens replaces the content at once and keeps the scroll position (NFR-03)", () => {
    const json = (rawBody: string) => (
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "json",
          rawBody,
          parsedBody: JSON.parse(rawBody) as unknown,
          sizeBytes: rawBody.length,
        })}
      />
    );
    const { rerender } = render(json("[1]"));
    const scroller = body();
    const content = scroller.firstElementChild;
    scroller.scrollTop = 40;

    rerender(json("[1,2,3]"));

    expect(body()).toBe(scroller);
    expect(scroller.scrollTop).toBe(40);
    expect(scroller.firstElementChild).not.toBe(content);
    expect(scroller.textContent).toBe("[\n  1,\n  2,\n  3\n]");
  });

  test("the body is a named region that the keyboard can reach and scroll (NFR-06)", () => {
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({ bodyClass: "text", rawBody: "hello" })}
      />,
    );

    const region = screen.getByRole("region", { name: "Response body" });
    expect(region.textContent).toBe("hello");
    expect(region.tabIndex).toBe(0);
  });

  test("shows JSON above the display limit as plain text with a note", () => {
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "json",
          rawBody: '{"a":1}',
          parsedBody: { a: 1 },
          sizeBytes: FORMAT_LIMIT_BYTES + 1,
        })}
      />,
    );

    expect(body().textContent).toBe('{"a":1}');
    expect(body().querySelector("[data-token]")).toBeNull();
    expect(screen.getByText(/larger than 256 KB/)).toBeDefined();
  });

  test("shows malformed JSON as raw text with the processing error", () => {
    const error = createProcessingError("JSON_PARSE_ERROR");
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "json",
          rawBody: '{"a":',
          processingError: error,
          sizeBytes: 5,
        })}
      />,
    );

    expect(body().textContent).toBe('{"a":');
    expect(screen.getByText(error.message)).toBeDefined();
  });

  test("shows HTML as text and never injects it", () => {
    const html = '<img src="x" onerror="alert(1)"><b>bold</b>';
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "text",
          contentType: "text/html",
          rawBody: html,
          sizeBytes: html.length,
        })}
      />,
    );

    expect(body().textContent).toBe(html);
    expect(body().querySelector("img, b")).toBeNull();
  });

  test("shows an explicit empty state", () => {
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({ bodyClass: "empty" })}
      />,
    );

    expect(screen.getByText("The response has no body.")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  test("does not display binary content", () => {
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "binary",
          contentType: "application/zip",
          sizeBytes: 2048,
        })}
      />,
    );

    expect(screen.getByText(/Binary content is not displayed/)).toBeDefined();
    expect(screen.getByText("application/zip · 2 KB")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  test("explains a body that could not be decoded", () => {
    const error = createProcessingError("DECODE_ERROR");
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "text",
          processingError: error,
          sizeBytes: 3,
        })}
      />,
    );

    expect(screen.getByText(error.message)).toBeDefined();
  });

  test("copies the formatted JSON that is shown", async () => {
    const user = userEvent.setup();
    render(
      <BodyTab
        {...NO_SEARCH}
        response={makeResponse({
          bodyClass: "json",
          rawBody: '{"a":[1]}',
          parsedBody: { a: [1] },
          sizeBytes: 9,
        })}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(await navigator.clipboard.readText()).toBe(
      '{\n  "a": [\n    1\n  ]\n}',
    );
  });
});
