import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { CompilerProbe } from "./compiler-probe";

// Without this, a configuration change could turn the compiler off and every other test would still pass.
test("component tests run code compiled by React Compiler (NFR-04, ADR-032)", async () => {
  const onRender = vi.fn();
  render(<CompilerProbe onRender={onRender} />);

  await userEvent.click(screen.getByRole("button", { name: "0" }));

  expect(screen.getByRole("button", { name: "1" })).toBeDefined();
  expect(onRender).toHaveBeenCalledTimes(1);
});
