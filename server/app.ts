/**
 * @file Composes the API: middleware order and routes.
 * Owns: `createApp(deps)` (tests inject config and clock) and the default `app` used by the Vercel entry.
 * Does not: contain business logic (services and src/domain do) or start a server.
 * Why: one composition root keeps tests and production behaviourally identical.
 */
import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import type { HealthResponse } from "../src/schemas/health.js";
import { getConfig, type Config } from "./config/env.js";
import type { AppEnv } from "./http/types.js";
import { createLogger, type Logger } from "./lib/logger.js";
import { RateLimiter } from "./lib/rate-limiter.js";
import { bodyLimits } from "./middleware/body-limits.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { originCheck } from "./middleware/origin-check.js";
import { rateLimit } from "./middleware/rate-limit.js";

/** Reported by the health check; bump on breaking contract changes. */
const API_VERSION = "0.1.0";

/** Dependencies a test can replace. */
export interface AppDeps {
  config: Config;
  logger: Logger;
  now: () => number;
}

/**
 * Builds the API.
 * @param deps - Configuration, logger and clock.
 * @returns A Hono app with every route under `/api`.
 * @example createApp({ config: buildConfig({}), logger: createLogger("error"), now: Date.now })
 */
export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use("*", requestId({ generator: () => randomUUID() }));
  // The API returns JSON only; nothing it serves should execute or be framed.
  app.use(
    "*",
    secureHeaders({
      contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    }),
  );
  app.use("/api/*", originCheck(deps.config.allowedOrigins));
  app.use("/api/*", bodyLimits());
  app.use("/api/*", rateLimit(new RateLimiter(deps.config.RATE_LIMIT_PER_MIN, deps.now), "api"));

  app.get("/api/health", (c) => {
    const body: HealthResponse = {
      status: "ok",
      version: API_VERSION,
      ai: deps.config.features.ai,
    };
    c.header("Cache-Control", "no-store");
    return c.json(body);
  });

  app.onError(errorHandler(deps.logger));
  app.notFound(notFoundHandler);
  return app;
}

/** The production app, configured from `process.env`. */
export const app = createApp({
  config: getConfig(),
  logger: createLogger(getConfig().LOG_LEVEL),
  now: Date.now,
});
