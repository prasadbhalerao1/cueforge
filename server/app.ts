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
import { geminiTransport, type LlmTransport } from "./adapters/gemini.js";
import { createTracer } from "./adapters/langfuse.js";
import { AiPool } from "./ai/pool.js";
import { briefHandler } from "./routes/brief.js";
import { planHandler } from "./routes/plan.js";
import { PlanService } from "./services/plan.js";

/** Reported by the health check; bump on breaking contract changes. */
const API_VERSION = "0.1.0";

/** Dependencies a test can replace. */
export interface AppDeps {
  config: Config;
  logger: Logger;
  now: () => number;
  /** Model transport; tests pass a fake, production uses Gemini. */
  transport?: LlmTransport;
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

  const pool = createPool(deps);
  const aiLimit = rateLimit(new RateLimiter(deps.config.PLAN_RATE_LIMIT_PER_MIN, deps.now), "ai");
  app.post(
    "/api/plan",
    aiLimit,
    planHandler({
      service: planService(deps, pool),
      logger: deps.logger,
      now: deps.now,
    }),
  );
  app.post("/api/parse-brief", aiLimit, briefHandler({ pool, now: deps.now }));
  app.get("/api/health", (c) => {
    const body: HealthResponse = {
      status: "ok",
      version: API_VERSION,
      ai: deps.config.features.ai,
      tracing: deps.config.features.tracing,
    };
    c.header("Cache-Control", "no-store");
    return c.json(body);
  });

  app.onError(errorHandler(deps.logger));
  app.notFound(notFoundHandler);
  return app;
}

/**
 * Builds the shared AI key/model pool.
 * @param deps - App dependencies.
 * @returns Configured AI pool.
 */
function createPool(deps: AppDeps): AiPool {
  const { config } = deps;
  return new AiPool(deps.transport ?? geminiTransport, {
    keys: config.GEMINI_API_KEYS,
    models: config.GEMINI_MODELS,
    dailyLimit: config.AI_DAILY_CALL_LIMIT,
    now: deps.now,
  });
}

/**
 * Wires the plan service: key pool, tracer and cache live as long as the server instance.
 * @param deps - App dependencies.
 * @param pool - Shared AI pool.
 * @returns Plan service.
 */
function planService(deps: AppDeps, pool: AiPool): PlanService {
  const { config } = deps;
  const trace = createTracer({
    host: config.LANGFUSE_HOST,
    publicKey: config.LANGFUSE_PUBLIC_KEY,
    secretKey: config.LANGFUSE_SECRET_KEY,
    logger: deps.logger,
  });
  return new PlanService({ pool, now: deps.now, trace });
}

/** The production app, configured from `process.env`. */
export const app = createApp({
  config: getConfig(),
  logger: createLogger(getConfig().LOG_LEVEL),
  now: Date.now,
});
