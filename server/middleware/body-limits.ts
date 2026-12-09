/**
 * @file Request body size limits per route.
 * Owns: the request body size cap for every API route.
 * Does not: parse bodies.
 * Why: SECURITY.md (DoS) - every body we accept is small; only a 12,000-character JD needs more room.
 */
import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { BODY_LIMIT_BYTES } from "../config/limits.js";
import { AppError } from "../lib/app-error.js";
import type { AppEnv } from "../http/types.js";

/**
 * Rejects bodies over the cap with the catalogued 413 error.
 * @throws {AppError} PAYLOAD_TOO_LARGE.
 */
function tooLarge(): never {
  throw new AppError("PAYLOAD_TOO_LARGE");
}

/**
 * Body size cap middleware.
 * @returns Hono middleware.
 */
export function bodyLimits(): MiddlewareHandler<AppEnv> {
  return bodyLimit({ maxSize: BODY_LIMIT_BYTES, onError: tooLarge });
}
