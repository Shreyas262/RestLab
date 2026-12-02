import { IDBFactory } from "fake-indexeddb";
import type { TemplateServices } from "@/features/templates/hooks/use-templates";
import {
  openTemplateStore,
  type TemplateStore,
} from "@/features/templates/template-store";

/** A low count keeps encryption tests fast; records store the count they used. */
export const TEST_ITERATIONS = 1_000;

/**
 * Template services backed by a fresh in-memory IndexedDB. Pass the same
 * `factory` to a second call to simulate a reload with the data kept.
 */
export function fakeTemplateServices(
  factory: IDBFactory = new IDBFactory(),
): TemplateServices & { factory: IDBFactory } {
  return {
    factory,
    openStore: () => openTemplateStore(factory),
    iterations: TEST_ITERATIONS,
  };
}

/** Stores a record that fails validation. Call it before the store is opened. */
export async function putDamagedRecord(factory: IDBFactory): Promise<void> {
  const raw = factory.open("restlab", 1);
  raw.onupgradeneeded = () =>
    raw.result.createObjectStore("templates", { keyPath: "id" });
  await new Promise<void>((resolve) => {
    raw.onsuccess = () => {
      const transaction = raw.result.transaction("templates", "readwrite");
      transaction.objectStore("templates").put({ id: "broken" });
      transaction.oncomplete = () => {
        raw.result.close();
        resolve();
      };
    };
  });
}

/** Like `fakeTemplateServices`, but after `hold()` every create and update waits for `release()`. */
export function holdableTemplateServices() {
  const services = fakeTemplateServices();
  let gate = Promise.resolve();
  let release = () => {};

  return {
    hold() {
      gate = new Promise((resolve) => {
        release = resolve;
      });
    },
    release: () => release(),
    services: {
      ...services,
      openStore: async () => {
        const opened = await services.openStore();
        if (!opened.ok) return opened;
        const store = opened.value;
        const held: TemplateStore = {
          ...store,
          create: (template) => gate.then(() => store.create(template)),
          update: (template) => gate.then(() => store.update(template)),
        };
        return { ...opened, value: held };
      },
    },
  };
}
