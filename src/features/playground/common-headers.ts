/**
 * Headers offered by the Add header menu (ADR-049). None may be one that the
 * browser refuses or the proxy drops, and `Authorization` belongs to the Auth tab.
 */
export type CommonHeader = {
  name: string;
  description: string;
} & (
  | {
      /** Most requests send this, so it is filled in and selected. */
      value: string;
    }
  | {
      /** Shown as the placeholder, because no value fits most requests. */
      example: string;
    }
);

export const COMMON_HEADERS: readonly CommonHeader[] = [
  {
    name: "Accept",
    description: "Formats you accept in the response",
    value: "application/json",
  },
  {
    name: "Accept-Language",
    description: "Languages you prefer in the response",
    example: "en-US, en;q=0.9",
  },
  {
    name: "Content-Type",
    description: "Format of the body. Replaces the type from the Body tab",
    value: "application/json",
  },
  {
    name: "Cache-Control",
    description: "Caching rules, such as no-cache to check with the server",
    value: "no-cache",
  },
  {
    name: "If-None-Match",
    description: "Answers 304 Not Modified if the ETag still matches",
    example: '"33a64df5"',
  },
  {
    name: "If-Modified-Since",
    description: "Answers 304 Not Modified if unchanged since the date",
    example: "Wed, 21 Oct 2015 07:28:00 GMT",
  },
];

/** The example for a header row's name, ignoring case and surrounding spaces. */
export function exampleValueFor(name: string): string | undefined {
  const key = name.trim().toLowerCase();
  const header = COMMON_HEADERS.find(
    (common) => common.name.toLowerCase() === key,
  );
  return header && "example" in header ? header.example : undefined;
}
