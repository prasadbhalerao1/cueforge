/**
 * @file Health-check contract.
 * Owns: the shape of GET /api/health.
 * Does not: check external services live (it reports which ones are configured).
 * Why: a missing key shows up immediately in production instead of as a silent fallback.
 */
import { z } from "./zod.js";

/** Reply of GET /api/health. */
export const HealthResponseSchema = z.strictObject({
  status: z.literal("ok"),
  version: z.string(),
  ai: z.boolean(),
  tracing: z.boolean(),
});

/** Inferred type of {@link HealthResponseSchema}. */
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
