/**
 * @file Short, readable previews of what each agent produced, streamed under its step.
 * Owns: turning drafts and findings into at most MAX_STEP_ITEMS one-line strings.
 * Does not: decide anything or change drafts (nodes and src/domain do).
 * Why: the user should see the actual work each agent did, not only that a step finished.
 */
import type { TaskDraft } from "../../src/domain/templates.js";
import type { ShoppingDraft } from "../../src/domain/shopping.js";
import { formatRupees } from "../../src/domain/budget.js";
import { formatMinutes } from "../../src/domain/time.js";
import type { BudgetLine, Finding, ScheduleItem } from "../../src/schemas/plan.js";
import { MAX_STEP_ITEMS } from "../../src/schemas/stream.js";

/** Longest preview line the stream contract allows. */
const MAX_LINE = 160;

/** Readable word for each finding status. */
const STATUS_WORD: Record<Finding["status"], string> = {
  pass: "Pass",
  fail: "Fail",
  fixed: "Fixed",
  open: "Open",
};

/**
 * Keeps a preview within the stream contract.
 * @param lines - Preview lines.
 * @returns At most MAX_STEP_ITEMS lines of at most MAX_LINE characters.
 */
export function clip(lines: readonly string[]): string[] {
  return lines.slice(0, MAX_STEP_ITEMS).map((line) => line.slice(0, MAX_LINE));
}

/**
 * Schedule preview, e.g. "10:00–10:35 Check-in".
 * @param items - Schedule blocks.
 * @returns Preview lines.
 */
export function schedulePreview(items: readonly ScheduleItem[]): string[] {
  return clip(
    items.map(
      (item) => `${formatMinutes(item.startMin)}–${formatMinutes(item.endMin)} ${item.title}`,
    ),
  );
}

/**
 * Budget preview, e.g. "Food and water: ₹12,000".
 * @param lines - Budget lines.
 * @returns Preview lines.
 */
export function budgetPreview(lines: readonly BudgetLine[]): string[] {
  return clip(lines.map((line) => `${line.label}: ${formatRupees(line.amount)}`));
}

/**
 * Checklist preview, e.g. "Book the hall (14 days before)".
 * @param tasks - Task drafts.
 * @returns Preview lines.
 */
export function tasksPreview(tasks: readonly TaskDraft[]): string[] {
  return clip(
    tasks.map(
      (task) =>
        `${task.title} (${task.leadDays === 0 ? "on the day" : `${task.leadDays} day${task.leadDays === 1 ? "" : "s"} before`})`,
    ),
  );
}

/**
 * Shopping preview, e.g. "Water bottles · 2 bottle per guest".
 * @param drafts - Item ideas.
 * @returns Preview lines.
 */
export function shoppingPreview(drafts: readonly ShoppingDraft[]): string[] {
  return clip(
    drafts.map(
      (draft) => `${draft.item} · ${draft.perUnit} ${draft.unit} ${draft.basis.replace("-", " ")}`,
    ),
  );
}

/**
 * Findings preview, e.g. "Pass budget.within-cap: ₹50,000 planned within ₹50,000."
 * @param findings - Code or AI findings.
 * @returns Preview lines.
 */
export function findingsPreview(findings: readonly Finding[]): string[] {
  return clip(findings.map((f) => `${STATUS_WORD[f.status]} ${f.rule}: ${f.message}`));
}
