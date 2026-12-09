/**
 * @file Contracts shared by the UI and the API: the error body every failed request returns.
 * Owns: the wire shape of API errors.
 * Does not: decide status codes (server/lib/app-error.ts does).
 * Why: the client validates every reply with the same schema the server builds it from.
 */
import { z } from "./zod.js";

/** Body of every non-2xx API response. */
export const ErrorBodySchema = z.strictObject({
  error: z.strictObject({
    code: z.string(),
    message: z.string(),
    requestId: z.string(),
    retryAfterSeconds: z.number().int().nonnegative().optional(),
  }),
});

/** Inferred type of {@link ErrorBodySchema}. */
export type ErrorBody = z.infer<typeof ErrorBodySchema>;
