import "server-only";
import {
  request as httpRequest,
  type ClientRequest,
  type IncomingMessage,
} from "node:http";
import { request as httpsRequest } from "node:https";
import {
  finished,
  Transform,
  Writable,
  type TransformCallback,
} from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  constants,
  createBrotliDecompress,
  createGunzip,
  createInflate,
  createInflateRaw,
} from "node:zlib";
import { PROXY_MARKER_HEADER } from "@/domain/request/proxy-headers";
import type { HttpMethod } from "@/domain/request/schema";
import { MAX_RESPONSE_BYTES } from "@/execution/limits";
import { failureFromAbort, ProxyFailureError } from "./failure";
import type { HeaderList } from "./header-policy";
import {
  createValidatingLookup,
  type IsBlocked,
  type ResolveHost,
} from "./validating-lookup";

const ACCEPT_ENCODING = "gzip, deflate, br";

// Some APIs refuse a request without one. Fixed, so it says nothing about the visitor.
const DEFAULT_USER_AGENT = "RestLab";

// Each encoding adds a decoder, so a server could otherwise ask for thousands of them.
const MAX_CONTENT_ENCODINGS = 5;

export interface UpstreamRequest {
  url: URL;
  method: HttpMethod;
  headers: HeaderList;
  body: string | null;
}

/** The caller must use exactly one of `readBody` and `discard`, or the connection stays open. */
export interface UpstreamResponse {
  status: number;
  statusText: string;
  /** Lowercased names, repeated headers combined, `Set-Cookie` one per entry. */
  headers: HeaderList;
  readBody: () => Promise<Uint8Array>;
  discard: () => void;
}

/** Sends one request without following redirects. Rejects with `ProxyFailureError`. */
export type SendHop = (
  hop: UpstreamRequest,
  signal: AbortSignal,
) => Promise<UpstreamResponse>;

/**
 * The real upstream transport (ADR-030). It checks every resolved address, but
 * an IP literal skips DNS, so callers run `checkDestination` first.
 */
export function createTransport({
  resolve,
  isBlocked,
}: { resolve?: ResolveHost; isBlocked?: IsBlocked } = {}): SendHop {
  const lookup = createValidatingLookup(resolve, isBlocked);

  return async (hop, signal) => {
    if (signal.aborted) throw failureFromAbort(signal);

    try {
      const send = hop.url.protocol === "https:" ? httpsRequest : httpRequest;
      const request = send(hop.url, {
        method: hop.method,
        lookup,
        // No pooled socket, so every request connects to an address checked for it.
        agent: false,
        signal,
      });
      const response = await sendAndWait(request, hop);

      return {
        status: response.statusCode ?? 0,
        statusText: response.statusMessage ?? "",
        headers: readHeaders(response),
        readBody: () => readBody(response, signal),
        discard: () => {
          response.destroy();
        },
      };
    } catch (error) {
      throw toProxyFailure(error, signal);
    }
  };
}

function sendAndWait(
  request: ClientRequest,
  hop: UpstreamRequest,
): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    request.on("response", resolve);
    // Stays attached: an error after the response arrived must not be unhandled.
    request.on("error", reject);
    // Without this listener Node drops the connection and reports nothing, so the call would never end.
    request.on("upgrade", (_response, socket) => {
      socket.destroy();
      reject(new ProxyFailureError("UPSTREAM_UNREACHABLE"));
    });

    request.setHeader("Accept-Encoding", ACCEPT_ENCODING);
    // Before the user's headers, so theirs replaces it.
    request.setHeader("User-Agent", DEFAULT_USER_AGENT);
    for (const [name, value] of hop.headers) request.setHeader(name, value);
    // After the user's headers, so theirs cannot replace it.
    request.setHeader(PROXY_MARKER_HEADER, "1");

    if (hop.body === null) {
      request.end();
    } else {
      // Node sends a DELETE body without a length unless it is set here.
      request.setHeader("Content-Length", Buffer.byteLength(hop.body));
      request.end(hop.body);
    }
  });
}

/** `Headers` gives the list the same shape the browser executor gets from Fetch. */
function readHeaders(response: IncomingMessage): HeaderList {
  const headers = new Headers();
  for (let i = 0; i + 1 < response.rawHeaders.length; i += 2) {
    headers.append(response.rawHeaders[i], response.rawHeaders[i + 1]);
  }
  return Array.from(headers.entries());
}

async function readBody(
  response: IncomingMessage,
  signal: AbortSignal,
): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  let total = 0;

  // Counts decoded bytes, so a small compressed body cannot expand past the limit (ADR-014).
  const collector = new Writable({
    write(chunk: Buffer, _encoding, done) {
      total += chunk.length;
      if (total > MAX_RESPONSE_BYTES) {
        done(new ProxyFailureError("RESPONSE_TOO_LARGE"));
        return;
      }
      chunks.push(chunk);
      done();
    },
  });

  try {
    await pipeline([response, ...createDecoders(response), collector], {
      signal,
    });
  } catch (error) {
    response.destroy();
    throw toProxyFailure(error, signal);
  }
  return Buffer.concat(chunks, total);
}

function createDecoders(response: IncomingMessage): Transform[] {
  const encodings = (response.headers["content-encoding"] ?? "")
    .split(",")
    .map((encoding) => encoding.trim().toLowerCase())
    .filter((encoding) => encoding !== "" && encoding !== "identity");

  if (encodings.length > MAX_CONTENT_ENCODINGS) {
    throw new ProxyFailureError("UPSTREAM_UNREACHABLE");
  }

  const decoders: Transform[] = [];
  // Encodings are listed in the order they were applied, so they are undone in reverse.
  for (const encoding of encodings.reverse()) {
    const decoder = createDecoder(encoding);
    // Like Fetch, leave the body as received when an encoding is unknown.
    if (decoder === null) return [];
    decoders.push(decoder);
  }
  return decoders;
}

// Browsers show a body whose compressed stream ends early; these flush modes do too.
const ZLIB_OPTIONS = {
  flush: constants.Z_SYNC_FLUSH,
  finishFlush: constants.Z_SYNC_FLUSH,
};

/**
 * `deflate` means zlib data, but some servers send it without the zlib header.
 * Browsers read both, so the first byte decides which decoder runs.
 */
class DeflateDecoder extends Transform {
  #inflate: Transform | null = null;

  override _transform(
    chunk: Buffer,
    encoding: BufferEncoding,
    done: TransformCallback,
  ) {
    this.#inflate ??= this.#start(chunk);
    this.#inflate.write(chunk, encoding, (error) => done(error));
  }

  override _flush(done: TransformCallback) {
    if (this.#inflate === null) {
      done();
      return;
    }
    // Unlike an "end" listener, this also works when extra bytes made it end already.
    finished(this.#inflate, { writable: false }, (error) => done(error));
    this.#inflate.end();
  }

  override _read(size: number) {
    this.#inflate?.resume();
    super._read(size);
  }

  override _destroy(error: Error | null, done: (error: Error | null) => void) {
    this.#inflate?.destroy();
    done(error);
  }

  #start(chunk: Buffer): Transform {
    // The low four bits of a zlib header name the method, and 8 is deflate.
    const hasHeader = (chunk[0] & 0x0f) === 8;
    const inflate = hasHeader
      ? createInflate(ZLIB_OPTIONS)
      : createInflateRaw(ZLIB_OPTIONS);
    inflate.on("data", (decoded: Buffer) => {
      // Pausing keeps a small body from expanding faster than the size limit is checked.
      if (!this.push(decoded)) inflate.pause();
    });
    inflate.on("error", (error) => this.destroy(error));
    return inflate;
  }
}

function createDecoder(encoding: string): Transform | null {
  switch (encoding) {
    case "gzip":
    case "x-gzip":
      return createGunzip(ZLIB_OPTIONS);
    case "deflate":
      return new DeflateDecoder();
    case "br":
      return createBrotliDecompress({
        flush: constants.BROTLI_OPERATION_FLUSH,
        finishFlush: constants.BROTLI_OPERATION_FLUSH,
      });
    default:
      return null;
  }
}

function toProxyFailure(
  error: unknown,
  signal: AbortSignal,
): ProxyFailureError {
  if (error instanceof ProxyFailureError) return error;
  if (signal.aborted) return failureFromAbort(signal);
  return new ProxyFailureError("UPSTREAM_UNREACHABLE");
}
