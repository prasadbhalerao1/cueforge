/**
 * @file Typed client for the same-origin API.
 * Owns: fetch calls, reply validation with the shared zod schemas and mapping failures to ApiError.
 * Does not: cache or retry, or render errors (components do).
 * Why: every byte from the network is untrusted, so replies are parsed by the same schemas the server uses.
 */
import type { z } from "zod";
import { ErrorBodySchema } from "../schemas/common.ts";
import {
  BriefParseResponseSchema,
  type BriefParseResponse,
  type EventInput,
} from "../schemas/event.ts";
import { HealthResponseSchema, type HealthResponse } from "../schemas/health.ts";
import { StreamEventSchema, type StreamEvent } from "../schemas/stream.ts";

/** Error with a stable code the UI maps to a designed state. */
export class ApiError extends Error {
  /**
   * @param code - Server error code, or NETWORK / BAD_RESPONSE for client-side failures.
   * @param message - Message safe to show to the user.
   */
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** NDJSON separates events with one newline. */
const NEWLINE = String.fromCharCode(10);

const BAD_RESPONSE = "The server sent an unexpected reply. Please try again.";

/**
 * Sends a request and validates the JSON reply.
 * @param path - API path, e.g. "/api/health".
 * @param schema - Expected reply schema.
 * @param init - Fetch options.
 * @returns The parsed reply.
 * @throws {ApiError} NETWORK, BAD_RESPONSE or the server's error code.
 */
async function request<T>(path: string, schema: z.ZodType<T>, init: RequestInit = {}): Promise<T> {
  // Absolute URL on our own origin: same request in the browser, and Node-based tests can intercept it.
  const response = await fetch(new URL(path, window.location.origin), init).catch(() => {
    throw new ApiError(
      "NETWORK",
      "We could not reach the server. Check your connection and try again.",
    );
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = ErrorBodySchema.safeParse(body);
    throw parsed.success
      ? new ApiError(parsed.data.error.code, parsed.data.error.message)
      : new ApiError("BAD_RESPONSE", BAD_RESPONSE);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError("BAD_RESPONSE", BAD_RESPONSE);
  return parsed.data;
}

/**
 * Maps a failed response to an ApiError using the server's error body.
 * @param response - Non-2xx response.
 * @returns ApiError.
 */
async function failure(response: Response): Promise<ApiError> {
  const parsed = ErrorBodySchema.safeParse(await response.json().catch(() => null));
  return parsed.success
    ? new ApiError(parsed.data.error.code, parsed.data.error.message)
    : new ApiError("BAD_RESPONSE", BAD_RESPONSE);
}

/**
 * Parses a single NDJSON line without throwing SyntaxError on truncated input.
 * @param line - Raw NDJSON line.
 * @returns Parsed JSON value or undefined.
 */
function parseJsonLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

/**
 * Streams a plan: each NDJSON line is validated and handed to `onEvent` as soon as it arrives.
 * @param input - Validated event.
 * @param options - Abort signal and event callback.
 * @param options.signal - Cancels the run.
 * @param options.onEvent - Receives each event.
 * @throws {ApiError} On HTTP errors, network loss or an invalid line.
 */
async function streamPlan(
  input: EventInput,
  options: { signal: AbortSignal; onEvent: (event: StreamEvent) => void },
): Promise<void> {
  const init = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    signal: options.signal,
  };
  const response = await fetch(new URL("/api/plan", window.location.origin), init).catch(() => {
    throw new ApiError(
      "NETWORK",
      "We could not reach the server. Check your connection and try again.",
    );
  });
  if (!response.ok || !response.body) throw await failure(response);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    buffer += chunk.value;
    const lines = buffer.split(NEWLINE);
    buffer = lines.pop() ?? "";
    for (const line of lines.filter(Boolean)) {
      const parsed = StreamEventSchema.safeParse(parseJsonLine(line));
      if (!parsed.success) throw new ApiError("BAD_RESPONSE", BAD_RESPONSE);
      options.onEvent(parsed.data);
    }
  }
}

/** The API surface used by the app. */
export const api = {
  health: (signal?: AbortSignal): Promise<HealthResponse> =>
    request("/api/health", HealthResponseSchema, signal ? { signal } : {}),
  parseBrief: (brief: string, signal?: AbortSignal): Promise<BriefParseResponse> =>
    request("/api/parse-brief", BriefParseResponseSchema, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ brief }),
      ...(signal ? { signal } : {}),
    }),
  streamPlan,
};
