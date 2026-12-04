import type { BodyFile } from "@/domain/response/body-file";

/** Long enough for the browser to start reading the file. */
export const REVOKE_DELAY_MS = 10_000;

export function saveFile({ name, content }: BodyFile) {
  // Always this type, so no browser opens response content as a page of RestLab.
  const blob = new Blob([content], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}
