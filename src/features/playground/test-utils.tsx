import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { controllableExecutor } from "@/test/fake-executor";
import { fakeTemplateServices } from "@/test/template-services";
import type { TemplateServices } from "@/features/templates/hooks/use-templates";
import { Playground } from "./playground";

/** Renders the playground with a fake executor and returns common queries. */
export function renderPlayground(
  templateServices: TemplateServices = fakeTemplateServices(),
) {
  const user = userEvent.setup();
  const fake = controllableExecutor();
  const { unmount } = render(
    // In a landmark, as on the page; axe reports content outside one.
    <main>
      <Playground
        executor={fake.executor}
        templateServices={templateServices}
      />
    </main>,
  );

  return {
    user,
    unmount,
    ...fake,
    method: () =>
      screen.getByRole<HTMLSelectElement>("combobox", { name: "Method" }),
    url: () => screen.getByRole<HTMLInputElement>("textbox", { name: "URL" }),
    strategy: () =>
      screen.getByRole<HTMLSelectElement>("combobox", { name: "Send from" }),
    send: () => screen.getByRole("button", { name: "Send" }),
    tab: (name: "Params" | "Auth" | "Headers" | "Body") =>
      screen.getByRole("tab", { name: new RegExp(`^${name}`) }),
    /** Adds an empty header row through the Add header menu, and waits until its name has focus. */
    async addHeader() {
      await user.click(screen.getByRole("button", { name: "Add header" }));
      await user.click(
        await screen.findByRole("menuitem", { name: "Custom header" }),
      );
      await waitFor(() => {
        const focused = document.activeElement?.getAttribute("aria-label");
        if (!/^Header \d+ name$/.test(focused ?? "")) {
          throw new Error("The new header row's name does not have focus.");
        }
      });
    },
    /** Types a valid URL and sends. */
    async sendTo(url = "https://api.example.com/items") {
      await user.type(screen.getByRole("textbox", { name: "URL" }), url);
      await user.click(screen.getByRole("button", { name: "Send" }));
    },
  };
}
