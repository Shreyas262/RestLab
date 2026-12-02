import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { SplitPane } from "./split-pane";

const POINTER = 1;
const AREA_LEFT = 100;
const DIVIDER_WIDTH = 32;
/** Both panes together, so one percent is 10 pixels. */
const PANES_WIDTH = 1000;

const divider = () => screen.getByRole("separator", { name: "Editor width" });
const position = () => Number(divider().getAttribute("aria-valuenow"));
const dividerLeft = () => AREA_LEFT + (position() / 100) * PANES_WIDTH;

function rect(left: number, width: number) {
  return new DOMRect(left, 0, width, 500);
}

/** jsdom has no layout and no pointer capture, so both are supplied here. */
function renderSplitPane() {
  const { container } = render(
    <SplitPane label="Editor width" start="editor" end="response" />,
  );
  const area = container.firstElementChild as HTMLElement;
  area.getBoundingClientRect = () =>
    rect(AREA_LEFT, PANES_WIDTH + DIVIDER_WIDTH);

  const handle = divider();
  handle.getBoundingClientRect = () => rect(dividerLeft(), DIVIDER_WIDTH);
  let captured: number | null = null;
  handle.setPointerCapture = (pointerId) => {
    captured = pointerId;
  };
  handle.hasPointerCapture = (pointerId) => captured === pointerId;
  return {
    area,
    release: () => {
      captured = null;
    },
  };
}

function press(clientX: number, button = 0) {
  fireEvent.pointerDown(divider(), { clientX, button, pointerId: POINTER });
}

function moveTo(clientX: number) {
  fireEvent.pointerMove(divider(), { clientX, pointerId: POINTER });
}

describe("SplitPane (NFR-02, NFR-06)", () => {
  test("starts in the middle and tells assistive technology its position and limits", () => {
    const { area } = renderSplitPane();

    expect(position()).toBe(50);
    expect(divider().getAttribute("aria-valuemin")).toBe("30");
    expect(divider().getAttribute("aria-valuemax")).toBe("70");
    expect(divider().getAttribute("aria-orientation")).toBe("vertical");
    const controlled = divider().getAttribute("aria-controls") ?? "";
    expect(document.getElementById(controlled)?.textContent).toBe("editor");
    expect(area.style.getPropertyValue("--start")).toBe("50fr");
    expect(area.style.getPropertyValue("--end")).toBe("50fr");
  });

  test("follows the pointer from where it was grabbed", () => {
    const { area } = renderSplitPane();

    press(dividerLeft() + 20);
    moveTo(dividerLeft() + 20);
    expect(position()).toBe(50);

    moveTo(AREA_LEFT + 620);
    expect(position()).toBe(60);
    expect(area.style.getPropertyValue("--start")).toBe("60fr");
    expect(area.style.getPropertyValue("--end")).toBe("40fr");
  });

  test("keeps at least 30% for each pane", () => {
    renderSplitPane();
    press(dividerLeft());

    moveTo(0);
    expect(position()).toBe(30);
    moveTo(5000);
    expect(position()).toBe(70);
  });

  test("does not move without a press, after release, or with another button", () => {
    const { release } = renderSplitPane();

    moveTo(AREA_LEFT + 600);
    expect(position()).toBe(50);

    press(dividerLeft(), 2);
    moveTo(AREA_LEFT + 600);
    expect(position()).toBe(50);

    press(dividerLeft());
    moveTo(AREA_LEFT + 600);
    release();
    moveTo(AREA_LEFT + 400);
    expect(position()).toBe(60);
  });

  test("moves with the arrow keys, Home, and End, within the limits", async () => {
    const user = userEvent.setup();
    renderSplitPane();
    await user.tab();
    expect(document.activeElement).toBe(divider());

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(position()).toBe(54);
    await user.keyboard("{ArrowLeft}");
    expect(position()).toBe(52);
    await user.keyboard("{End}{ArrowRight}");
    expect(position()).toBe(70);
    await user.keyboard("{Home}{ArrowLeft}");
    expect(position()).toBe(30);
  });

  test("leaves other keys alone", () => {
    renderSplitPane();

    expect(fireEvent.keyDown(divider(), { key: "ArrowDown" })).toBe(true);
    expect(fireEvent.keyDown(divider(), { key: "Home" })).toBe(false);
  });

  test("returns to the middle on a double-click", async () => {
    const user = userEvent.setup();
    renderSplitPane();
    await user.tab();
    await user.keyboard("{End}");

    fireEvent.doubleClick(divider());

    expect(position()).toBe(50);
  });
});
