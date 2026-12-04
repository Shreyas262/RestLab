import type { FieldError, FieldErrors } from "react-hook-form";
import type { AuthField } from "@/domain/request/auth";
import type { KeyValueRow, RequestConfig } from "@/domain/request/schema";

export const REQUEST_TABS = ["params", "auth", "headers", "body"] as const;
export type RequestTab = (typeof REQUEST_TABS)[number];

export function isRequestTab(value: string): value is RequestTab {
  return (REQUEST_TABS as readonly string[]).includes(value);
}

export function tabHasErrors(
  errors: FieldErrors<RequestConfig>,
  tab: RequestTab,
): boolean {
  return errors[tab] !== undefined;
}

/** The message of the first error, in the order the fields appear. */
export function firstErrorMessage(
  errors: FieldErrors<RequestConfig>,
): string | undefined {
  const headerErrors = (errors.headers ?? []) as readonly (
    FieldErrors<KeyValueRow> | undefined
  )[];
  // Their type depends on the authentication type, so TypeScript knows no field they all have.
  const authErrors = (errors.auth ?? {}) as Partial<
    Record<AuthField, FieldError>
  >;
  return [
    errors.url,
    authErrors.token,
    authErrors.username,
    authErrors.name,
    authErrors.value,
    ...headerErrors.flatMap((row) => [row?.key, row?.value]),
    errors.body?.content,
  ].find((error) => error?.message)?.message;
}

/**
 * The tab to show after a failed Send. Inactive tab panels are unmounted, so an
 * error in one would otherwise be invisible. Stays put when the active tab has an error.
 */
export function tabToShowForErrors(
  errors: FieldErrors<RequestConfig>,
  active: RequestTab,
): RequestTab {
  if (tabHasErrors(errors, active)) return active;
  return REQUEST_TABS.find((tab) => tabHasErrors(errors, tab)) ?? active;
}
