/**
 * @file What-if: re-checks a finished plan for a different guest count or budget, entirely in code.
 * Owns: rescaling the budget and shopping list, re-running the code checks and listing what changed.
 * Does not: call AI (0 calls by design, SRS §11) or touch the schedule and tasks.
 * Why: organisers negotiate numbers; seeing the effect instantly, with reasons, is the useful part.
 */
import type { EventInput } from "../schemas/event.js";
import type { Plan } from "../schemas/plan.js";
import { distribute } from "./budget.js";
import { runChecks, type Draft } from "./checks.js";
import { buildShopping, draftsOf } from "./shopping.js";

/** Numbers the user can change after planning. */
export interface WhatIfChange {
  guests: number;
  budget: number;
}

/** The recomputed plan, its input and the changes worth pointing out. */
export interface WhatIfResult {
  input: EventInput;
  plan: Plan;
  changed: string[];
}

/**
 * Turns a finished plan back into a draft (tasks keep their lead days).
 * @param plan - Finished plan.
 * @returns Draft.
 */
function draftOf(plan: Plan): Draft {
  return {
    schedule: plan.schedule,
    budget: plan.budget,
    tasks: plan.checklist.map((task) => ({
      title: task.title,
      tag: task.tag,
      leadDays: task.leadDays,
    })),
  };
}

/**
 * Applies a what-if change.
 * @param plan - Plan from the agents.
 * @param context - Original input, the change and today.
 * @param context.input - Original event.
 * @param context.change - New guests and budget.
 * @param context.today - Today's date.
 * @returns New plan, input and changed-check messages.
 * @example whatIf(plan, { input, change: { guests: 400, budget: 50000 }, today }).changed // ["Now failing: Food ₹..."]
 */
export function whatIf(
  plan: Plan,
  context: { input: EventInput; change: WhatIfChange; today: string },
): WhatIfResult {
  const input = { ...context.input, ...context.change };
  const budget = distribute(input.budget, plan.budget, (line) => line.amount).map(
    ({ item, amount }) => ({ ...item, amount }),
  );
  const draft = { ...draftOf(plan), budget };
  const checks = runChecks(draft, { input, today: context.today });
  const before = new Map(
    plan.findings
      .filter((f) => f.lane === "code" && f.status !== "fixed")
      .map((f) => [f.id, f.status]),
  );
  const changed = checks
    .filter((f) => (before.get(f.id) ?? "pass") !== f.status)
    .map((f) => `${f.status === "pass" ? "Now passing" : "Now failing"}: ${f.message}`);
  const ai = plan.findings.filter((f) => f.lane === "ai");
  const shopping = buildShopping(budget, draftsOf(plan.shopping), input);
  return { input, plan: { ...plan, budget, shopping, findings: [...checks, ...ai] }, changed };
}
