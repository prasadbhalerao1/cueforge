/**
 * @file The single application error type and its catalogue of codes.
 * Owns: error codes, their HTTP status and the safe message shown to users.
 * Does not: log or format responses (the error middleware does).
 * Why: one error type mapped in one place means no route can leak a stack trace or an upstream body.
 */
import type { ContentfulStatusCode } from "hono/utils/http-status";

/** Every error code the API can return, with its HTTP status and default user-facing message. */
const ERROR_CATALOGUE = {
  VALIDATION_FAILED: [400, "Some of the information sent was not valid."],
  UNSUPPORTED_MEDIA_TYPE: [415, "Requests must be sent as JSON."],
  PAYLOAD_TOO_LARGE: [413, "That request is too large."],
  FORBIDDEN_ORIGIN: [403, "This request came from a site that is not allowed."],
  NOT_FOUND: [404, "We could not find that."],
  RATE_LIMITED: [429, "Too many requests. Please wait a moment and try again."],
  UPSTREAM_UNAVAILABLE: [503, "A service we depend on could not be reached. Please try again."],
  INTERNAL: [500, "Something went wrong on our side."],
} as const satisfies Record<string, readonly [ContentfulStatusCode, string]>;

/** Known error code. */
export type ErrorCode = keyof typeof ERROR_CATALOGUE;

/** Application error: safe to show; never wraps upstream messages. */
export class AppError extends Error {
  readonly status: ContentfulStatusCode;

  /**
   * @param code - Catalogue code (decides status and default message).
   * @param options - Optional safe message override, field details and Retry-After seconds.
   * @param options.message - User-safe message replacing the default.
   * @param options.details - Field-level validation details.
   * @param options.retryAfterSeconds - Seconds until the client may retry (429/503).
   */
  constructor(
    readonly code: ErrorCode,
    readonly options: { message?: string; details?: unknown; retryAfterSeconds?: number } = {},
  ) {
    super(options.message ?? ERROR_CATALOGUE[code][1]);
    this.name = "AppError";
    this.status = ERROR_CATALOGUE[code][0];
  }
}
