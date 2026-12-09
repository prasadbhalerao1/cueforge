/**
 * @file Contract for a finished plan and the parts the agents draft.
 * Owns: schedule, budget, checklist, finding and plan shapes shared by the API stream and the UI.
 * Does not: compute or check anything (src/domain does).
 * Why: the UI validates every streamed event with the same schema the server builds it from.
 */
import { z } from "./zod.js";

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

/**
 * One block on the event-day timeline; minutes are counted from midnight.
 * `detail` and `needs` are the run-of-show notes Workhorse drafts; `owner` is assigned by code.
 */
const ScheduleItemSchema = z.strictObject({
  id: z.string().max(40),
  title: z.string().min(1).max(80),
  startMin: z.number().int().min(0).max(1440),
  endMin: z.number().int().min(0).max(1440),
  detail: z.string().max(160).optional(),
  needs: z.string().max(100).optional(),
  owner: z.string().max(30).optional(),
});

/** What a shopping quantity scales with; code multiplies it by the event's numbers. */
export const SHOPPING_BASES = ["per-guest", "per-organiser", "per-event"] as const;

/** Shopping quantity basis. */
export type ShoppingBasis = (typeof SHOPPING_BASES)[number];

/** One purchase; `qty`, `unitPrice` and `amount` are computed by code from the budget line it belongs to. */
const ShoppingItemSchema = z.strictObject({
  id: z.string().max(40),
  category: z.enum(BUDGET_CATEGORIES),
  item: z.string().min(1).max(60),
  unit: z.string().min(1).max(20),
  basis: z.enum(SHOPPING_BASES),
  perUnit: z.number().int().min(1).max(10),
  qty: z.number().int().min(1),
  unitPrice: z.number().int().min(0),
  amount: z.number().int().min(0),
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
  /** Defaults to empty so plans saved before the shopping list existed still load. */
  shopping: z.array(ShoppingItemSchema).max(40).default([]),
  findings: z.array(FindingSchema).max(60),
  source: z.enum(["ai", "template"]),
});

/** Schedule block. */
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
/** Budget line. */
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
/** Checklist task. */
export type Task = z.infer<typeof TaskSchema>;
/** Shopping list item. */
export type ShoppingItem = z.infer<typeof ShoppingItemSchema>;
/** Devil's Advocate finding. */
export type Finding = z.infer<typeof FindingSchema>;
/** Complete plan. */
export type Plan = z.infer<typeof PlanSchema>;
