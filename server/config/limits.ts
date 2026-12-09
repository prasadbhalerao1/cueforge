/**
 * @file Server limits: sizes, timeouts and budgets in one place.
 * Owns: every numeric limit the API applies (add timeouts and budgets here as adapters are added).
 * Does not: read environment variables (env.ts does).
 * Why: no magic numbers in handlers; each value states why it exists.
 */

/** Largest JSON body accepted; real requests are a few KB, so this blocks abuse without blocking users. */
export const BODY_LIMIT_BYTES = 16 * 1024;
