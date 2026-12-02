import axe from "axe-core";

/**
 * Problems that axe finds on the current page, one line per rule with the
 * elements it names. jsdom has no layout, so the rules about color are off and
 * contrast is checked by hand (TESTING_STRATEGY.md §7).
 */
export async function findAccessibilityProblems(): Promise<string[]> {
  const { violations } = await axe.run(document.body, {
    rules: {
      "color-contrast": { enabled: false },
      "link-in-text-block": { enabled: false },
    },
    resultTypes: ["violations"],
  });
  return violations.map(
    ({ id, help, nodes }) =>
      `${id}: ${help} (${nodes.map(({ html }) => html).join(", ")})`,
  );
}
