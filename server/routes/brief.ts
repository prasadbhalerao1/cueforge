/**
 * @file POST /api/parse-brief: turns a rough event brief into validated structured fields.
 * Owns: request validation, running the brief extractor with deterministic fallback, and returning BriefParseResponse.
 * Does not: run the agent trio (routes/plan.ts) or store any data.
 * Why: lets users start from plain-English event ideas and timelines before reviewing structured fields.
 */
import type { Context } from "hono";
import { mergeExtractedEvent, parseBriefFallback } from "../../src/domain/parse-brief.js";
import { BriefParseRequestSchema, type BriefParseResponse } from "../../src/schemas/event.js";
import { briefPrompt } from "../agents/prompts/brief.js";
import type { AiPool } from "../ai/pool.js";
import { runPrompt } from "../ai/run-prompt.js";
import type { AppEnv } from "../http/types.js";
import { AppError } from "../lib/app-error.js";
import { todayIn } from "./plan.js";

/** Dependencies for {@link briefHandler}. */
export interface BriefRouteDeps {
  pool: AiPool;
  now: () => number;
}

/**
 * Builds the handler for `POST /api/parse-brief`.
 * @param deps - Shared AI pool and clock.
 * @returns Hono handler returning structured EventInput and its source (`ai` or `fallback`).
 */
export function briefHandler(deps: BriefRouteDeps) {
  return async (c: Context<AppEnv>) => {
    const parsed = BriefParseRequestSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError("VALIDATION_FAILED", { details });
    }
    const today = todayIn(deps.now());
    const brief = parsed.data.brief;
    c.header("Cache-Control", "no-store");
    if (!deps.pool.available()) {
      const body: BriefParseResponse = {
        event: parseBriefFallback(brief, today),
        source: "fallback",
      };
      return c.json(body);
    }
    const result = await runPrompt(
      { pool: deps.pool, now: deps.now, record: () => undefined },
      briefPrompt,
      { brief, today },
    );
    const body: BriefParseResponse = result.ok
      ? { event: mergeExtractedEvent(result.value, brief, today), source: "ai" }
      : { event: parseBriefFallback(brief, today), source: "fallback" };
    return c.json(body);
  };
}
