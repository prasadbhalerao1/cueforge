/**
 * @file Devil's Advocate repairs that code can make safely, each recorded as a before → after fix.
 * Owns: budget fitting, schedule repacking, adding missing mandatory tasks and the last-resort food rebalance.
 * Does not: judge which issues exist (checks.ts) or ask the AI to revise (the agent graph does).
 * Why: cheap, exact fixes need no LLM call (SRS §11); only judgement calls are sent back to Workhorse.
 */
import type { BudgetCategory, Finding, MandatoryTag } from "../schemas/plan.js";
import { CATEGORY_LABELS, contingencyOf, fitToBudget, totalOf } from "./budget.js";
import type { CheckContext, Draft } from "./checks.js";
import { MIN_FOOD_SHARE_OF_FLOOR, PER_GUEST_FLOOR } from "./profiles.js";
import { repack } from "./schedule.js";
import { MANDATORY_TASKS } from "./templates.js";
import { toMinutes } from "./time.js";

/** A repaired draft and the fixes applied. */
export interface RepairResult {
  draft: Draft;
  fixes: Finding[];
}

/** Optional spending cut first when food is short, least essential first. */
const CUT_ORDER: BudgetCategory[] = ["decor", "prizes", "publicity", "sound", "logistics", "venue"];

const rupees = (value: number): string => `₹${value.toLocaleString("en-IN")}`;

const fix = (rule: string, message: string): Finding => ({
  id: `fix:${rule}`,
  lane: "code",
  rule,
  severity: "blocking",
  status: "fixed",
  message,
});

/**
 * Applies every repair whose rule failed.
 * @param draft - Current draft.
 * @param failing - Failing findings from `runChecks`.
 * @param context - Event and today.
 * @returns Repaired draft and fix records.
 * @example repairDraft(overspent, failing, ctx).fixes[0].message // "Rebalanced budget ₹52,400 (reserve ₹0) → ₹50,000 (reserve ₹5,000)."
 */
export function repairDraft(
  draft: Draft,
  failing: readonly Finding[],
  context: CheckContext,
): RepairResult {
  const rules = new Set(failing.map((item) => item.rule));
  const fixes: Finding[] = [];
  let next = draft;
  if (rules.has("budget.within-cap") || rules.has("budget.contingency")) {
    const budget = fitToBudget(next.budget, context.input.budget);
    const before = `${rupees(totalOf(next.budget))} (reserve ${rupees(contingencyOf(next.budget))})`;
    const after = `${rupees(totalOf(budget))} (reserve ${rupees(contingencyOf(budget))})`;
    fixes.push(fix("budget.within-cap", `Rebalanced budget ${before} → ${after}.`));
    next = { ...next, budget };
  }
  if (rules.has("schedule.no-overlap") || rules.has("schedule.in-window")) {
    const start = toMinutes(context.input.startTime);
    next = {
      ...next,
      schedule: repack(next.schedule, { start, end: start + context.input.durationHours * 60 }),
    };
    fixes.push(
      fix("schedule.no-overlap", "Moved clashing blocks back to back inside the event hours."),
    );
  }
  const missing = failing
    .filter((item) => item.rule === "checklist.mandatory")
    .map((item) => item.itemId);
  const added = missing.filter(
    (tag): tag is MandatoryTag => tag !== undefined && tag in MANDATORY_TASKS,
  );
  if (added.length) {
    next = { ...next, tasks: [...next.tasks, ...added.map((tag) => MANDATORY_TASKS[tag])] };
    fixes.push(fix("checklist.mandatory", `Added missing tasks: ${added.join(", ")}.`));
  }
  return { draft: next, fixes };
}

/**
 * Last resort after revisions run out: moves money from optional lines into food until the per-guest minimum is met.
 * @param draft - Draft whose food line is short.
 * @param context - Event and today.
 * @returns Draft and the fix (none when nothing could move).
 */
export function rebalanceFood(draft: Draft, context: CheckContext): RepairResult {
  const { guests, eventType } = context.input;
  const need = Math.ceil(PER_GUEST_FLOOR[eventType] * MIN_FOOD_SHARE_OF_FLOOR) * guests;
  const short = need - totalOf(draft.budget.filter((line) => line.category === "food"));
  if (short <= 0) return { draft, fixes: [] };
  const budget = draft.budget.map((line) => ({ ...line }));
  let moved = 0;
  for (const category of CUT_ORDER) {
    const source = budget.find((line) => line.category === category);
    const take = source ? Math.min(source.amount, short - moved) : 0;
    if (source) source.amount -= take;
    moved += take;
  }
  if (moved === 0) return { draft, fixes: [] };
  const food = budget.find((line) => line.category === "food");
  if (food) food.amount += moved;
  else
    budget.unshift({
      id: "budget-food",
      category: "food",
      label: CATEGORY_LABELS.food,
      amount: moved,
    });
  return {
    draft: { ...draft, budget },
    fixes: [fix("budget.food-per-guest", `Moved ${rupees(moved)} from optional lines into food.`)],
  };
}
