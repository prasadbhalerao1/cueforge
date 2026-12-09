/**
 * @file Contract for a finished plan and the parts the agents draft.
 * Owns: schedule, budget, checklist, finding and plan shapes shared by the API stream and the UI.
 * Does not: compute or check anything (src/domain does).
 * Why: the UI validates every streamed event with the same schema the server builds it from.
 */
import { z } from "zod";

/** Budget categories; a fixed list lets code compare drafts and apply event-type weights. */
export const BUDGET_CATEGORIES = [
  "venue",
  "food",
  "sound",
  "decor",
  "publicity",
  "prizes",
  "logistics",
  "safety",
  "contingency",
] as const;

/** Budget category id. */
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

/** Tags that mark checklist tasks code must find (water, first aid, permissions...). */
export const TASK_TAGS = [
  "water",
  "first-aid",
  "permission",
  "security",
  "rain-plan",
  "cake",
  "general",
] as const;

/** Checklist tag. */
export type TaskTag = (typeof TASK_TAGS)[number];

/** Tags code can require; "general" is never mandatory. */
export type MandatoryTag = Exclude<TaskTag, "general">;

/** One block on the event-day timeline; minutes are counted from midnight. */
const ScheduleItemSchema = z.strictObject({
  id: z.string().max(40),
  title: z.string().min(1).max(80),
  startMin: z.number().int().min(0).max(1440),
  endMin: z.number().int().min(0).max(1440),
});

/** One budget line in whole rupees. */
const BudgetLineSchema = z.strictObject({
  id: z.string().max(40),
  category: z.enum(BUDGET_CATEGORIES),
  label: z.string().min(1).max(80),
  amount: z.number().int().min(0),
});

/** One checklist task; `dueDate` and `owner` are filled by code. */
const TaskSchema = z.strictObject({
  id: z.string().max(40),
  title: z.string().min(1).max(100),
  tag: z.enum(TASK_TAGS),
  leadDays: z.number().int().min(0).max(60),
  dueDate: z.iso.date(),
  owner: z.string().max(30),
  late: z.boolean(),
});

/** Who produced a finding: tested code with numbers, or the AI's unverified opinion. */
const FindingSchema = z.strictObject({
  id: z.string(),
  lane: z.enum(["code", "ai"]),
  rule: z.string().max(60),
  severity: z.enum(["blocking", "warning", "info"]),
  status: z.enum(["pass", "fail", "fixed", "open"]),
  message: z.string().max(300),
  itemId: z.string().max(40).optional(),
});

/** A plan as the user sees it. */
export const PlanSchema = z.strictObject({
  schedule: z.array(ScheduleItemSchema).max(30),
  budget: z.array(BudgetLineSchema).max(20),
  checklist: z.array(TaskSchema).max(40),
  findings: z.array(FindingSchema).max(60),
  source: z.enum(["ai", "template"]),
});

/** Schedule block. */
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
/** Budget line. */
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
/** Checklist task. */
export type Task = z.infer<typeof TaskSchema>;
/** Devil's Advocate finding. */
export type Finding = z.infer<typeof FindingSchema>;
/** Complete plan. */
export type Plan = z.infer<typeof PlanSchema>;
