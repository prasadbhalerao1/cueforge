/**
 * @file What every agent node needs: the event, today, the AI runtime, the event emitter and the call budget.
 * Owns: the `AgentDeps` type and the budget check shared by nodes.
 * Does not: contain node logic (nodes.ts, finalize.ts).
 * Why: nodes stay pure functions of (state, deps), so tests drive them with a fake pool and a captured emitter.
 */
import type { EventInput } from "../../src/schemas/event.js";
import type { StreamEvent } from "../../src/schemas/stream.js";
import type { RunContext } from "../ai/run-prompt.js";
import { MAX_AI_CALLS_PER_PLAN, PLAN_DEADLINE_MS } from "../config/limits.js";

/** Per-request dependencies for the agent graph. */
export interface AgentDeps {
  input: EventInput;
  today: string;
  run: RunContext;
  emit: (event: StreamEvent) => void;
  startedAt: number;
  /** Model calls made so far in this request (updated by the trace sink). */
  calls: () => number;
}

/**
 * Whether another AI call fits this request's budget, deadline and the instance's daily limit.
 * @param deps - Agent dependencies.
 * @param needed - Calls the next step would make.
 * @returns True when the step may use AI.
 */
export function canUseAi(deps: AgentDeps, needed = 1): boolean {
  const inTime = deps.run.now() - deps.startedAt < PLAN_DEADLINE_MS;
  return inTime && deps.calls() + needed <= MAX_AI_CALLS_PER_PLAN && deps.run.pool.available();
}
