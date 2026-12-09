/**
 * @file Builds the deterministic template draft and turns any checked draft into the final plan.
 * Owns: the no-AI plan (SRS R10) and the final assembly (dated checklist, findings, source label).
 * Does not: call AI or decide which findings exist (checks.ts, the agent graph).
 * Why: the template path and the AI path end in the same finalisation, so both are checked the same way.
 */
import type { EventInput } from "../schemas/event.js";
import type { Finding, Plan } from "../schemas/plan.js";
import { allocate } from "./budget.js";
import { buildChecklist } from "./checklist.js";
import type { Draft } from "./checks.js";
import { BUDGET_WEIGHTS, mandatoryItems } from "./profiles.js";
import { layout } from "./schedule.js";
import { buildShopping, type ShoppingDraft } from "./shopping.js";
import { MANDATORY_TASKS, SEGMENTS, templateTasks, type TaskDraft } from "./templates.js";
import { toMinutes } from "./time.js";

/**
 * Mandatory tasks for an event as drafts.
 * @param input - Event.
 * @returns Task drafts for every mandatory tag.
 */
function mandatoryTasks(input: EventInput): TaskDraft[] {
  return mandatoryItems(input).map((item) => MANDATORY_TASKS[item.tag]);
}

/**
 * The plan code builds on its own from the event-type template.
 * @param input - Event.
 * @returns A complete draft that passes the code checks.
 * @example templateDraft(fest).budget.at(-1)?.category // "contingency"
 */
export function templateDraft(input: EventInput): Draft {
  const start = toMinutes(input.startTime);
  return {
    schedule: layout(SEGMENTS[input.eventType], { start, end: start + input.durationHours * 60 }),
    budget: allocate(input.budget, BUDGET_WEIGHTS[input.eventType]),
    tasks: [...templateTasks(input.eventType), ...mandatoryTasks(input)],
  };
}

/** What finalisation needs besides the draft. */
export interface FinalizeOptions {
  input: EventInput;
  today: string;
  findings: Finding[];
  source: Plan["source"];
  /** Workhorse's item ideas; empty means every category uses its default purchase. */
  shopping: readonly ShoppingDraft[];
}

/**
 * Assembles the final plan: dates the checklist, gives each schedule block an owner and sizes the shopping list.
 * @param draft - Checked draft.
 * @param options - Event, today, findings, source and shopping ideas.
 * @returns Plan ready to show.
 */
export function finalizePlan(draft: Draft, options: FinalizeOptions): Plan {
  const { input, today, findings, source } = options;
  return {
    schedule: draft.schedule.map((item, index) => ({
      ...item,
      owner: `Organiser ${(index % input.teamSize) + 1}`,
    })),
    budget: draft.budget,
    checklist: buildChecklist(draft.tasks, {
      eventDate: input.date,
      today,
      teamSize: input.teamSize,
    }),
    shopping: buildShopping(draft.budget, options.shopping, input),
    findings,
    source,
  };
}
