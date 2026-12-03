import { screen, waitFor } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { renderPlayground } from "./test-utils";

const bodyType = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "Body type" });
const bodyContent = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Body" });

describe("Body tab (FR-01)", () => {
  test("starts with no body and hides the editor", async () => {
    const { user, tab } = renderPlayground();
    await user.click(tab("Body"));

    expect(bodyType().value).toBe("none");
    expect(screen.queryByRole("textbox", { name: "Body" })).toBeNull();
  });

  test("is disabled for GET, and content survives switching methods", async () => {
    const { user, tab, method } = renderPlayground();
    await user.click(tab("Body"));
    await user.selectOptions(method(), "POST");
    await user.selectOptions(bodyType(), "text");
    await user.type(bodyContent(), "hello");

    await user.selectOptions(method(), "GET");

    expect(screen.getByText(/GET requests don't send a body/)).toBeDefined();
    expect(bodyType().disabled).toBe(true);
    expect(bodyContent().disabled).toBe(true);
    expect(bodyContent().value).toBe("hello");

    await user.selectOptions(method(), "PATCH");

    expect(bodyType().disabled).toBe(false);
    expect(bodyContent().disabled).toBe(false);
    expect(bodyContent().value).toBe("hello");
  });

  test("content is kept when the type is switched to None and back", async () => {
    const { user, tab, method } = renderPlayground();
    await user.click(tab("Body"));
    await user.selectOptions(method(), "POST");
    await user.selectOptions(bodyType(), "text");
    await user.type(bodyContent(), "kept");

    await user.selectOptions(bodyType(), "none");
    await user.selectOptions(bodyType(), "text");

    expect(bodyContent().value).toBe("kept");
  });

  test("sends the body with the request", async () => {
    const { user, tab, method, calls, sendTo } = renderPlayground();
    await user.click(tab("Body"));
    await user.selectOptions(method(), "PUT");
    await user.selectOptions(bodyType(), "json");
    await user.type(bodyContent(), '{{"id": 1}');

    expect(screen.getByText("Content-Type: application/json")).toBeDefined();

    await sendTo();

    expect(calls[0].request.method).toBe("PUT");
    expect(calls[0].request.body).toEqual({
      type: "json",
      content: '{"id": 1}',
    });
  });

  test("invalid JSON blocks Send, shows the error, and focuses the editor", async () => {
    const { user, tab, method, executor, sendTo } = renderPlayground();
    await user.click(tab("Body"));
    await user.selectOptions(method(), "POST");
    await user.selectOptions(bodyType(), "json");
    await user.type(bodyContent(), "{{not json");
    await user.click(tab("Params"));

    await sendTo();

    expect(executor).not.toHaveBeenCalled();
    expect(tab("Body").getAttribute("aria-selected")).toBe("true");
    const error = screen.getByText(/^The body is not valid JSON\./);
    expect(bodyContent().getAttribute("aria-invalid")).toBe("true");
    expect(bodyContent().getAttribute("aria-describedby")).toBe(error.id);
    await waitFor(() => expect(document.activeElement).toBe(bodyContent()));
  });

  test("GET with leftover invalid JSON still sends, with the content preserved", async () => {
    const { user, tab, method, calls, sendTo } = renderPlayground();
    await user.click(tab("Body"));
    await user.selectOptions(method(), "POST");
    await user.selectOptions(bodyType(), "json");
    await user.type(bodyContent(), "{{not json");
    await user.selectOptions(method(), "GET");

    await sendTo();

    expect(calls).toHaveLength(1);
    expect(calls[0].request.method).toBe("GET");
    expect(calls[0].request.body).toEqual({
      type: "json",
      content: "{not json",
    });
  });
});

describe("Format JSON (FR-01, NFR-06)", () => {
  const format = () => screen.queryByRole("button", { name: "Format JSON" });

  async function withJson(content: string) {
    const playground = renderPlayground();
    const { user, tab, method } = playground;
    await user.selectOptions(method(), "POST");
    await user.click(tab("Body"));
    await user.selectOptions(bodyType(), "json");
    await user.click(bodyContent());
    await user.paste(content);
    return playground;
  }

  test("indents the body without changing a value, and that is what is sent", async () => {
    const { user, calls, sendTo } = await withJson(
      '{"id":12345678901234567890,"tags":["a"]}',
    );
    const formatted =
      '{\n  "id": 12345678901234567890,\n  "tags": [\n    "a"\n  ]\n}';

    await user.click(screen.getByRole("button", { name: "Format JSON" }));
    expect(bodyContent().value).toBe(formatted);
    await sendTo();

    expect(calls[0].request.body.content).toBe(formatted);
  });

  test("explains invalid JSON, focuses the editor, and forgets it on the next edit", async () => {
    const { user } = await withJson('{"a":');

    await user.click(screen.getByRole("button", { name: "Format JSON" }));

    const error = screen.getByText(/^The body is not valid JSON\./);
    expect(bodyContent().value).toBe('{"a":');
    expect(bodyContent().getAttribute("aria-describedby")).toBe(error.id);
    expect(document.activeElement).toBe(bodyContent());

    await user.keyboard("1}");

    expect(screen.queryByText(/^The body is not valid JSON\./)).toBeNull();
    expect(bodyContent().hasAttribute("aria-invalid")).toBe(false);
  });

  test("is only offered for a JSON body that can be sent", async () => {
    const { user, method } = await withJson("{}");
    expect(format()).not.toBeNull();

    await user.selectOptions(bodyType(), "text");
    expect(format()).toBeNull();

    await user.selectOptions(bodyType(), "json");
    await user.selectOptions(method(), "GET");
    expect(format()).toBeNull();
  });
});
