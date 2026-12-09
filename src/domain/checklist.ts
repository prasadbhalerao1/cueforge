/**
 * @file Turns task drafts into a dated, owned checklist counted back from the event date.
 * Owns: due dates, owners, late flags and the "D-n" countdown label.
 * Does not: decide which tasks are mandatory (profiles.ts) or write task titles (templates/Workhorse).
 * Why: forgotten items show up too late; a due date per task, counted from the event, makes them visible early.
 */
import type { Task } from "../schemas/plan.js";
import type { TaskDraft } from "./templates.js";
import { addDays, daysBetween } from "./time.js";

/** Context needed to date and assign tasks. */
export interface ChecklistContext {
  eventDate: string;
  today: string;
  teamSize: number;
}

/**
 * Dates, assigns and flags tasks. Tasks are ordered by due date and assigned round-robin so
 * each organiser gets an even share spread across the weeks.
 * @param drafts - Tasks with lead days.
 * @param context - Event date, today and team size.
 * @returns Checklist sorted by due date.
 * @example buildChecklist([{ title: "Book venue", tag: "general", leadDays: 21 }], ctx)[0].dueDate // event date - 21 days
 */
export function buildChecklist(drafts: readonly TaskDraft[], context: ChecklistContext): Task[] {
  const dated = drafts
    .map((draft) => ({ draft, dueDate: addDays(context.eventDate, -draft.leadDays) }))
    .sort(
      (a, b) => a.dueDate.localeCompare(b.dueDate) || a.draft.title.localeCompare(b.draft.title),
    );
  return dated.map(({ draft, dueDate }, index) => ({
    id: `task-${index + 1}`,
    title: draft.title,
    tag: draft.tag,
    leadDays: draft.leadDays,
    dueDate,
    owner: `Organiser ${(index % context.teamSize) + 1}`,
    late: dueDate < context.today,
  }));
}

/**
 * Countdown label relative to the event day.
 * @param task - Dated task.
 * @param eventDate - Event date.
 * @returns "D-day" or "D-n".
 * @example countdownLabel({ dueDate: "2027-01-01" }, "2027-01-22") // "D-21"
 */
export function countdownLabel(task: Pick<Task, "dueDate">, eventDate: string): string {
  const days = daysBetween(task.dueDate, eventDate);
  return days === 0 ? "D-day" : `D-${days}`;
}

/**
 * Days the organiser has left before the event.
 * @param today - Today's date.
 * @param eventDate - Event date.
 * @returns Days remaining (0 on the day).
 */
export function daysLeft(today: string, eventDate: string): number {
  return daysBetween(today, eventDate);
}
