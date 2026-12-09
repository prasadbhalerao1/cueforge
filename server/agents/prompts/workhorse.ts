/**
 * @file Workhorse prompts v1: draft the schedule, budget and checklist sections (one call each, run in parallel).
 * Owns: wording, schemas, grounding and conversion of each section into domain types.
 * Does not: check or fix the drafts (Devil's Advocate code does) or date tasks (src/domain/checklist.ts).
 * Why: one structured call per section keeps the plan to 3 calls; leads are enums so code computes every date.
 */
import { z } from "zod";
import type { EventInput } from "../../../src/schemas/event.js";
import {
  BUDGET_CATEGORIES,
  TASK_TAGS,
  type BudgetLine,
  type ScheduleItem,
} from "../../../src/schemas/plan.js";
import type { TaskDraft } from "../../../src/domain/templates.js";
import { toMinutes } from "../../../src/domain/time.js";
import type { PromptModule } from "../../ai/run-prompt.js";
import { UNTRUSTED_RULE, eventBlock } from "./shared.js";

/** Input to every section prompt. */
export interface SectionInput {
  event: EventInput;
  focus: string;
}

/** Lead-time choices; code maps them to days so dates are never model output. */
const LEAD_DAYS = {
  "same-day": 0,
  "1-day": 1,
  "3-days": 3,
  "1-week": 7,
  "2-weeks": 14,
  "3-weeks": 21,
} as const;
const LEADS = ["same-day", "1-day", "3-days", "1-week", "2-weeks", "3-weeks"] as const;

/** Plain string in the model schema (Gemini rejects regex patterns); the format is checked in `ground`. */
const time = z.string().max(5);
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const ScheduleOut = z.strictObject({
  blocks: z
    .array(
      z.strictObject({
        title: z.string().min(1).max(60),
        start: time,
        end: time,
        detail: z.string().min(1).max(140),
        needs: z.string().min(1).max(80),
      }),
    )
    .min(3)
    .max(12),
});
const BudgetOut = z.strictObject({
  lines: z
    .array(
      z.strictObject({
        category: z.enum(BUDGET_CATEGORIES),
        label: z.string().min(1).max(60),
        amount: z.number().int().min(0),
      }),
    )
    .min(2)
    .max(10),
});
const ChecklistOut = z.strictObject({
  tasks: z
    .array(
      z.strictObject({
        title: z.string().min(1).max(90),
        tag: z.enum(TASK_TAGS),
        lead: z.enum(LEADS),
      }),
    )
    .min(4)
    .max(15),
});

/** Workhorse schedule draft. */
export type ScheduleOutput = z.infer<typeof ScheduleOut>;
/** Workhorse budget draft. */
export type BudgetOutput = z.infer<typeof BudgetOut>;
/** Workhorse checklist draft. */
export type ChecklistOutput = z.infer<typeof ChecklistOut>;

const role =
  "You are Workhorse on a three-agent event planning team for Indian student organisers.";
const tail = [UNTRUSTED_RULE, "Reply with JSON matching the schema only."];
/**
 * The user message every Workhorse section prompt shares.
 * @param input - Event and Mastermind's focus for this section.
 * @returns Prompt text.
 */
export function sectionUser(input: SectionInput): string {
  return `${eventBlock(input.event)}\nMASTERMIND_FOCUS: ${input.focus}`;
}

/** Schedule section prompt (v2 adds the run-of-show detail and setup needs per block). */
export const schedulePrompt: PromptModule<SectionInput, ScheduleOutput> = {
  id: "workhorse-schedule",
  version: 2,
  maxOutputTokens: 1400,
  system: [
    role,
    "Draft the event-day timeline as 3-12 blocks with 24-hour HH:MM start and end inside the event hours, incorporating any sessions or timing wishes in the organiser notes.",
    "For each block add detail (what happens and who runs it, one sentence) and needs (equipment or setup ready before it starts).",
    ...tail,
  ].join("\n"),
  buildUser: sectionUser,
  schema: ScheduleOut,
  ground: (output) =>
    output.blocks.every(
      (b) => HH_MM.test(b.start) && HH_MM.test(b.end) && toMinutes(b.end) > toMinutes(b.start),
    )
      ? output
      : null,
};

/** Budget section prompt. */
export const budgetPrompt: PromptModule<SectionInput, BudgetOutput> = {
  id: "workhorse-budget",
  version: 1,
  maxOutputTokens: 800,
  system: [
    role,
    "Split budget_inr into 2-10 lines using the given categories, whole rupees, including a contingency line.",
    ...tail,
  ].join("\n"),
  buildUser: sectionUser,
  schema: BudgetOut,
  ground: (output) => output,
};

/** Checklist section prompt. */
export const checklistPrompt: PromptModule<SectionInput, ChecklistOutput> = {
  id: "workhorse-checklist",
  version: 1,
  maxOutputTokens: 800,
  system: [
    role,
    "List 4-15 preparation tasks. Tag water, first-aid, permission, security, rain-plan or cake tasks with that tag, else general.",
    "Choose how long before the event each task must be done (lead).",
    ...tail,
  ].join("\n"),
  buildUser: sectionUser,
  schema: ChecklistOut,
  ground: (output) => output,
};

/**
 * Converts schedule blocks to timeline items.
 * @param output - Grounded draft.
 * @returns Schedule items.
 */
export function toSchedule(output: ScheduleOutput): ScheduleItem[] {
  return output.blocks.map((block, index) => ({
    id: `slot-${index + 1}`,
    title: block.title,
    startMin: toMinutes(block.start),
    endMin: toMinutes(block.end),
    detail: block.detail,
    needs: block.needs,
  }));
}

/**
 * Converts budget lines, giving each a stable id.
 * @param output - Grounded draft.
 * @returns Budget lines.
 */
export function toBudget(output: BudgetOutput): BudgetLine[] {
  return output.lines.map((line, index) => ({ id: `budget-${index + 1}`, ...line }));
}

/**
 * Converts tasks, mapping lead choices to days.
 * @param output - Grounded draft.
 * @returns Task drafts.
 */
export function toTasks(output: ChecklistOutput): TaskDraft[] {
  return output.tasks.map((task) => ({
    title: task.title,
    tag: task.tag,
    leadDays: LEAD_DAYS[task.lead],
  }));
}
