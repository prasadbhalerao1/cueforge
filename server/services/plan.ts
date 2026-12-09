/**
 * @file Plan use case: cache lookup, running the agent graph, counting calls and handing records to the tracer.
 * Owns: one plan request end to end, independent of HTTP.
 * Does not: parse requests or write the stream (routes/plan.ts), or call Gemini directly (ai/pool.ts).
 * Why: identical requests cost zero AI calls (SRS §11), and tests can run a whole plan with a fake pool.
 */
import type { EventInput } from "../../src/schemas/event.js";
import type { StreamEvent } from "../../src/schemas/stream.js";
import type { AiPool } from "../ai/pool.js";
import type { CallRecord } from "../ai/run-prompt.js";
import { runAgents } from "../agents/graph.js";
import { PLAN_CACHE_SIZE, PLAN_CACHE_TTL_MS } from "../config/limits.js";
import { sha256 } from "../lib/hash.js";
import { LruCache } from "../lib/lru-cache.js";

/** Long-lived dependencies of the plan service. */
export interface PlanServiceDeps {
  pool: AiPool;
  now: () => number;
  /** Receives every model call record after the plan (Langfuse or a no-op). */
  trace: (summary: PlanTrace) => Promise<void>;
}

/** What one plan cost; holds hashes and numbers only, never user text. */
export interface PlanTrace {
  inputHash: string;
  startedAt: number;
  calls: CallRecord[];
  revisions: number;
  ms: number;
  source: string;
}

/** Plan request service with an in-memory cache of finished plans. */
export class PlanService {
  private readonly cache: LruCache<StreamEvent & { type: "plan" }>;

  /** @param deps - Pool, clock and tracer. */
  constructor(private readonly deps: PlanServiceDeps) {
    this.cache = new LruCache(PLAN_CACHE_SIZE, PLAN_CACHE_TTL_MS, deps.now);
  }

  /**
   * Plans an event, streaming progress through `emit`.
   * @param input - Validated event.
   * @param options - Today's date and the event sink.
   * @param options.today - Organiser's current date ("YYYY-MM-DD").
   * @param options.emit - Receives stream events in order.
   */
  async plan(
    input: EventInput,
    options: { today: string; emit: (event: StreamEvent) => void },
  ): Promise<void> {
    const inputHash = sha256(JSON.stringify({ input, today: options.today }));
    const cached = this.cache.get(inputHash);
    if (cached) {
      options.emit({ ...cached, stats: { ...cached.stats, cached: true } });
      return;
    }
    const calls: CallRecord[] = [];
    const startedAt = this.deps.now();
    const run = {
      pool: this.deps.pool,
      now: this.deps.now,
      record: (call: CallRecord) => calls.push(call),
    };
    const { plan, revisions } = await runAgents({
      input,
      today: options.today,
      run,
      emit: options.emit,
      startedAt,
      calls: () => calls.length,
    });
    const ms = this.deps.now() - startedAt;
    const event = {
      type: "plan" as const,
      plan,
      stats: { aiCalls: calls.length, revisions, ms, cached: false },
    };
    if (plan.source === "ai") this.cache.set(inputHash, event);
    options.emit(event);
    await this.deps.trace({ inputHash, startedAt, calls, revisions, ms, source: plan.source });
  }
}
