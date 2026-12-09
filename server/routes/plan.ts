/**
 * @file POST /api/plan: validates the event, then streams agent events as NDJSON until the plan is ready.
 * Owns: request validation (shape and "date not in the past"), the stream protocol and mid-stream errors.
 * Does not: plan anything (services/plan.ts) or map thrown errors before the stream starts (error middleware).
 * Why: streaming lets the user watch Mastermind, Workhorse and Devil's Advocate work instead of a 15 s spinner.
 */
import type { Context } from "hono";
import { stream } from "hono/streaming";
import { EventInputSchema } from "../../src/schemas/event.js";
import type { StreamEvent } from "../../src/schemas/stream.js";
import type { AppEnv } from "../http/types.js";
import { AppError } from "../lib/app-error.js";
import type { Logger } from "../lib/logger.js";
import type { PlanService } from "../services/plan.js";

/** Planning is in India; "today" follows the organiser's calendar, not the server's UTC clock. */
const ORGANISER_TIME_ZONE = "Asia/Kolkata";

/**
 * Today's date in the organiser's time zone.
 * @param now - Milliseconds since epoch.
 * @returns "YYYY-MM-DD".
 * @example todayIn(Date.UTC(2027, 0, 1, 20)) // "2027-01-02" (01:30 IST)
 */
export function todayIn(now: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ORGANISER_TIME_ZONE }).format(now);
}

/** Route dependencies. */
export interface PlanRouteDeps {
  service: PlanService;
  logger: Logger;
  now: () => number;
}

/**
 * Builds the handler.
 * @param deps - Service, logger and clock.
 * @returns Hono handler.
 */
export function planHandler(deps: PlanRouteDeps) {
  return async (c: Context<AppEnv>) => {
    const parsed = EventInputSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new AppError("VALIDATION_FAILED", { details });
    }
    const today = todayIn(deps.now());
    if (parsed.data.date < today) {
      throw new AppError("VALIDATION_FAILED", {
        details: [{ field: "date", message: "Choose today or a future date." }],
      });
    }
    c.header("Content-Type", "application/x-ndjson; charset=utf-8");
    c.header("Cache-Control", "no-store");
    return stream(c, async (out) => {
      const write = (event: StreamEvent) => void out.write(`${JSON.stringify(event)}\n`);
      try {
        await deps.service.plan(parsed.data, { today, emit: write });
      } catch {
        deps.logger.error("plan.failed", { requestId: c.get("requestId") });
        write({
          type: "error",
          message: "Planning stopped unexpectedly. Your inputs are kept; please try again.",
        });
      }
    });
  };
}
