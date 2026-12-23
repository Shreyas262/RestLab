import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { DIRECTORY_CHECKED, PUBLIC_APIS } from "../public-apis";
import { ApiEntry } from "./public-api-entry";

const api = { ...PUBLIC_APIS[0], lastChecked: DIRECTORY_CHECKED };

describe("public API entry (FR-09)", () => {
  test("leaves out the check date that the page gives for all", () => {
    render(<ApiEntry api={api} />);
    expect(screen.queryByText("Last checked")).toBeNull();
  });

  test("shows its own check date when it differs", () => {
    render(<ApiEntry api={{ ...api, lastChecked: "2026-12-20" }} />);
    expect(screen.getByText("Last checked")).toBeDefined();
    expect(screen.getByText("2026-12-20")).toBeDefined();
  });
});
