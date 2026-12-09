/**
 * @file Interactive checklist view with D-n countdown, due dates, owners and browser-local task completion.
 * Owns: task checkbox state for the active plan session.
 * Does not: compute due dates or owners (src/domain/checklist.ts does).
 * States: unchecked, checked, late warning. A11y: native checkboxes inside labelled rows ≥ 44 px tall.
 */
import { useState } from "react";
import { countdownLabel } from "../../domain/checklist.ts";
import type { Plan } from "../../schemas/plan.ts";

/**
 * Checklist as an interactive countdown to the event.
 * @param props - Plan and event date.
 * @param props.plan - Plan to show.
 * @param props.eventDate - Event date ("YYYY-MM-DD").
 * @returns Interactive task list.
 */
export function ChecklistView({ plan, eventDate }: { plan: Plan; eventDate: string }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const doneCount = plan.checklist.filter((task) => done[task.id]).length;
  return (
    <div>
      <p className="mb-2 font-mono text-xs text-ink-muted tabular-nums">
        {doneCount} of {plan.checklist.length} tasks checked off
      </p>
      <ul className="divide-y divide-border">
        {plan.checklist.map((task) => {
          const checked = Boolean(done[task.id]);
          return (
            <li key={task.id}>
              <label className="flex min-h-11 flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setDone((prev) => ({ ...prev, [task.id]: !prev[task.id] }));
                  }}
                  className="size-4 self-center accent-[var(--color-accent)]"
                />
                <span className="w-14 shrink-0 font-mono text-sm font-semibold text-accent tabular-nums">
                  {countdownLabel(task, eventDate)}
                </span>
                <span
                  className={`min-w-44 flex-1 font-medium ${checked ? "text-ink-muted line-through" : ""}`}
                >
                  {task.title}
                </span>
                <span className="text-sm text-ink-muted">
                  <span className="font-mono tabular-nums">{task.dueDate}</span> · {task.owner}
                  {task.late && !checked && (
                    <strong className="ml-2 text-danger">Late: start today</strong>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
