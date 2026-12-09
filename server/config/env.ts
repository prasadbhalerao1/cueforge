/**
 * @file Validated server configuration derived from environment variables.
 * Owns: parsing process.env with zod, defaults, and feature flags {github, ai, tracing}.
 * Does not: read files or print values (secrets never leave this module except to the adapters that need them).
 * Why: the API must fail fast on malformed config but keep working in documented degraded modes when optional
 * secrets are absent (CLAUDE.md §8).
 */
import { z } from "zod";

/** Comma-separated list → trimmed, non-empty entries. */
const csv = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );

/** Empty strings count as "not set" so `KEY=` in an env file behaves like an absent key. */

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  GEMINI_API_KEYS: csv,
  GEMINI_MODELS: csv.transform((models) => (models.length ? models : ["gemini-3.5-flash-lite"])),
  AI_DAILY_CALL_LIMIT: z.coerce.number().int().positive().default(500),
  APP_URL: z.url().default("http://localhost:5173"),
  ALLOWED_ORIGINS: csv,
  RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(30),
  PLAN_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(6),
  LANGFUSE_PUBLIC_KEY: z.string().default(""),
  LANGFUSE_SECRET_KEY: z.string().default(""),
  LANGFUSE_HOST: z.url().default("https://cloud.langfuse.com"),
});

/** Typed configuration. */
export type Config = ReturnType<typeof buildConfig>;

/**
 * Parses an environment record into configuration and feature flags.
 * @param env - Usually `process.env`; tests pass a plain object.
 * @returns Validated config.
 * @throws {z.ZodError} When a present variable is malformed.
 * @example buildConfig({ GITHUB_TOKEN: "x" }).features.github // true
 */
export function buildConfig(env: Record<string, string | undefined>) {
  const parsed = EnvSchema.parse(env);
  const allowedOrigins = [...new Set([...parsed.ALLOWED_ORIGINS, new URL(parsed.APP_URL).origin])];
  return {
    ...parsed,
    allowedOrigins,
    isProduction: parsed.NODE_ENV === "production",
    features: {
      ai: parsed.GEMINI_API_KEYS.length > 0,
      tracing: parsed.LANGFUSE_PUBLIC_KEY.length > 0 && parsed.LANGFUSE_SECRET_KEY.length > 0,
    },
  };
}

let current: Config | undefined;

/**
 * Configuration for this process, parsed once from `process.env`.
 * @returns The cached config.
 */
export function getConfig(): Config {
  current ??= buildConfig(process.env);
  return current;
}
