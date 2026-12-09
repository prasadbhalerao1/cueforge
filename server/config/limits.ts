/**
 * @file Server limits: sizes, timeouts and budgets in one place.
 * Owns: every numeric limit the API applies (add timeouts and budgets here as adapters are added).
 * Does not: read environment variables (env.ts does).
 * Why: no magic numbers in handlers; each value states why it exists.
 */

/** Largest JSON body accepted; real requests are a few KB, so this blocks abuse without blocking users. */
export const BODY_LIMIT_BYTES = 16 * 1024;

/** One model attempt; flash-lite answers structured prompts in 1–4 s, so 8 s means it is stuck. */
export const AI_ATTEMPT_TIMEOUT_MS = 8000;

/** A key that hit a per-minute quota rests for a minute before it is tried again. */
export const AI_COOLDOWN_MS = 60_000;

/** Whole-plan deadline; after it the remaining steps use the template path (SRS §11). */
export const PLAN_DEADLINE_MS = 25_000;

/** Hard cap on model calls per plan request (SRS §11). */
export const MAX_AI_CALLS_PER_PLAN = 8;

/** Workhorse gets at most two send-backs before code finalises (SRS R8). */
export const MAX_REVISIONS = 2;

/** Identical requests within a day reuse the plan; 200 entries is far above one instance's traffic. */
export const PLAN_CACHE_SIZE = 200;
export const PLAN_CACHE_TTL_MS = 86_400_000;
