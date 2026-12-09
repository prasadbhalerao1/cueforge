/**
 * @file Devil's Advocate, code lane: named checks over a draft plan, each with the numbers behind it.
 * Owns: pass/fail for budget cap, contingency, food per guest, overlaps, event window, mandatory and late tasks.
 * Does not: fix anything (repair.ts does) or give opinions (the AI lane does, labelled as unverified).
 * Why: an LLM cannot reliably catch its own mistakes; these checks are the external verifier (SRS U1).
 */
import type { EventInput } from "../schemas/event.js";
import type { BudgetLine, Finding, ScheduleItem } from "../schemas/plan.js";
import { contingencyOf, totalOf } from "./budget.js";
import { MIN_CONTINGENCY_RATE, MIN_FOOD_SHARE_OF_FLOOR, PER_GUEST_FLOOR } from "./profiles.js";
import type { TaskDraft } from "./templates.js";
import { checklistChecks, scheduleChecks } from "./checks-timing.js";

/** A plan before it is final: tasks still carry lead days, not dates. */
export interface Draft {
  schedule: ScheduleItem[];
  budget: BudgetLine[];
  tasks: TaskDraft[];
}

/** Event plus today's date. */
export interface CheckContext {
  input: EventInput;
  today: string;
}

/** Rules code can repair itself; any other failing blocking rule is sent back to Workhorse. */
export const REPAIRABLE_RULES = new Set([
  "budget.within-cap",
  "budget.contingency",
  "schedule.no-overlap",
  "schedule.in-window",
  "checklist.mandatory",
]);

const rupees = (value: number): string => `₹${value.toLocaleString("en-IN")}`;

/**
 * Builds a finding; a passing check is recorded too, so the user sees what was verified.
 * @param fields - Rule, outcome and message.
 * @returns Code-lane finding.
 */
export function finding(
  fields: Pick<Finding, "rule" | "severity" | "message"> & { ok: boolean; itemId?: string },
): Finding {
  const { ok, itemId, ...rest } = fields;
  const id = itemId ? `${rest.rule}:${itemId}` : rest.rule;
  return { id, lane: "code", status: ok ? "pass" : "fail", ...rest, ...(itemId ? { itemId } : {}) };
}

/**
 * Budget checks: cap, contingency and food per guest.
 * @param budget - Draft lines.
 * @param input - Event.
 * @returns Findings.
 */
function budgetChecks(budget: readonly BudgetLine[], input: EventInput): Finding[] {
  const total = totalOf(budget);
  const reserve = contingencyOf(budget);
  const food = totalOf(budget.filter((line) => line.category === "food"));
  const foodFloor = Math.ceil(PER_GUEST_FLOOR[input.eventType] * MIN_FOOD_SHARE_OF_FLOOR);
  const foodPerGuest = Math.floor(food / input.guests);
  return [
    finding({
      rule: "budget.within-cap",
      severity: "blocking",
      ok: total <= input.budget,
      message:
        total <= input.budget
          ? `${rupees(total)} planned within ${rupees(input.budget)}.`
          : `${rupees(total)} planned vs ${rupees(input.budget)} budget: ${rupees(total - input.budget)} over.`,
    }),
    finding({
      rule: "budget.contingency",
      severity: "blocking",
      ok: reserve >= input.budget * MIN_CONTINGENCY_RATE,
      message: `Contingency ${rupees(reserve)} (${Math.round((reserve / input.budget) * 100)}% of budget; minimum ${MIN_CONTINGENCY_RATE * 100}%).`,
    }),
    finding({
      rule: "budget.food-per-guest",
      severity: "blocking",
      ok: foodPerGuest >= foodFloor,
      message: `Food ${rupees(food)} = ${rupees(foodPerGuest)} per guest (minimum ${rupees(foodFloor)} for ${input.guests} guests).`,
    }),
  ];
}

/**
 * Runs every code check over a draft.
 * @param draft - Schedule, budget and task drafts.
 * @param context - Event and today.
 * @returns Findings (passes and failures).
 * @example runChecks(overspentDraft, ctx).find((f) => f.rule === "budget.within-cap")?.status // "fail"
 */
export function runChecks(draft: Draft, context: CheckContext): Finding[] {
  return [
    ...budgetChecks(draft.budget, context.input),
    ...scheduleChecks(draft.schedule, context.input),
    ...checklistChecks(draft.tasks, context),
  ];
}
