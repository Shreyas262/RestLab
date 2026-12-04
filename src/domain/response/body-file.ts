import { base64ToBytes } from "./base64";
import { parseContentType } from "./content-type";
import type { BodyClass, NormalizedResponse } from "./model";

export interface BodyFile {
  name: string;
  /** Text is the body as received, decoded. Bytes are exactly what arrived. */
  content: string | Uint8Array<ArrayBuffer>;
}

const EXTENSIONS = new Map([
  ["application/ecmascript", "js"],
  ["application/graphql", "graphql"],
  ["application/gzip", "gz"],
  ["application/javascript", "js"],
  ["application/msword", "doc"],
  ["application/pdf", "pdf"],
  ["application/vnd.ms-excel", "xls"],
  [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "pptx",
  ],
  ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"],
  [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "docx",
  ],
  ["application/x-7z-compressed", "7z"],
  ["application/x-gzip", "gz"],
  ["application/x-javascript", "js"],
  ["application/x-ndjson", "ndjson"],
  ["application/x-tar", "tar"],
  ["application/x-yaml", "yaml"],
  ["application/x-zip-compressed", "zip"],
  ["application/xml", "xml"],
  ["application/yaml", "yaml"],
  ["application/zip", "zip"],
  ["audio/mpeg", "mp3"],
  ["audio/ogg", "ogg"],
  ["audio/wav", "wav"],
  ["font/woff", "woff"],
  ["font/woff2", "woff2"],
  ["image/avif", "avif"],
  ["image/bmp", "bmp"],
  ["image/gif", "gif"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/svg+xml", "svg"],
  ["image/tiff", "tiff"],
  ["image/vnd.microsoft.icon", "ico"],
  ["image/webp", "webp"],
  ["image/x-icon", "ico"],
  ["text/calendar", "ics"],
  ["text/css", "css"],
  ["text/csv", "csv"],
  ["text/html", "html"],
  ["text/javascript", "js"],
  ["text/markdown", "md"],
  ["text/xml", "xml"],
  ["text/yaml", "yaml"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
]);

const FALLBACK_EXTENSIONS: Readonly<Record<BodyClass, string>> = {
  json: "json",
  text: "txt",
  image: "bin",
  binary: "bin",
  empty: "bin",
};

/**
 * The body as a file to save, or `null` when there is nothing to save. The name
 * comes from the content type only, so a server cannot choose it (ADR-046).
 */
export function bodyFile(response: NormalizedResponse): BodyFile | null {
  const name = `response.${extension(response)}`;
  if (response.bodyBase64 !== undefined) {
    return { name, content: base64ToBytes(response.bodyBase64) };
  }
  return response.rawBody === undefined
    ? null
    : { name, content: response.rawBody };
}

function extension({ contentType, bodyClass }: NormalizedResponse): string {
  const essence = parseContentType(contentType)?.essence ?? "";
  const known = EXTENSIONS.get(essence);
  if (known) return known;
  return essence.endsWith("+xml") ? "xml" : FALLBACK_EXTENSIONS[bodyClass];
}
