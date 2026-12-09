/**
 * @file Devil's Advocate, code lane: timing checks (schedule clashes, event window, mandatory and late tasks).
 * Owns: findings about when things happen.
 * Does not: check money (checks.ts) or repair anything (repair.ts).
 * Why: split from checks.ts so each file stays small and owns one kind of rule.
 */
import type { EventInput } from "../schemas/event.js";
import type { Finding, ScheduleItem } from "../schemas/plan.js";
import { buildChecklist } from "./checklist.js";
import { finding, type CheckContext } from "./checks.js";
import { mandatoryItems } from "./profiles.js";
import { findOverlaps, outsideWindow } from "./schedule.js";
import type { TaskDraft } from "./templates.js";
import { formatMinutes, toMinutes } from "./time.js";

/**
 * Schedule checks: overlaps and blocks outside the event window.
 * @param schedule - Draft blocks.
 * @param input - Event.
 * @returns Findings.
 */
export function scheduleChecks(schedule: readonly ScheduleItem[], input: EventInput): Finding[] {
  const start = toMinutes(input.startTime);
  const window = { start, end: start + input.durationHours * 60 };
  const overlaps = findOverlaps(schedule).map((o) =>
    finding({
      rule: "schedule.no-overlap",
      severity: "blocking",
      ok: false,
      itemId: o.second.id,
      message: `"${o.second.title}" starts ${o.minutes} min before "${o.first.title}" ends.`,
    }),
  );
  const outside = outsideWindow(schedule, window).map((item) =>
    finding({
      rule: "schedule.in-window",
      severity: "blocking",
      ok: false,
      itemId: item.id,
      message: `"${item.title}" (${formatMinutes(item.startMin)}–${formatMinutes(item.endMin)}) is outside ${formatMinutes(window.start)}–${formatMinutes(window.end)}.`,
    }),
  );
  const ok = (rule: string, message: string): Finding =>
    finding({ rule, severity: "blocking", ok: true, message });
  return [
    ...(overlaps.length
      ? overlaps
      : [ok("schedule.no-overlap", `${schedule.length} blocks, no clashes.`)]),
    ...(outside.length
      ? outside
      : [
          ok(
            "schedule.in-window",
            `All blocks inside ${formatMinutes(window.start)}–${formatMinutes(window.end)}.`,
          ),
        ]),
  ];
}

/**
 * Checklist checks: mandatory items present and tasks still achievable before the event.
 * @param tasks - Draft tasks.
 * @param context - Event and today.
 * @returns Findings.
 */
export function checklistChecks(tasks: readonly TaskDraft[], context: CheckContext): Finding[] {
  const tags = new Set(tasks.map((task) => task.tag));
  const mandatory = mandatoryItems(context.input).map((item) =>
    finding({
      rule: "checklist.mandatory",
      severity: "blocking",
      ok: tags.has(item.tag),
      itemId: item.tag,
      message: tags.has(item.tag) ? `Includes ${item.tag}.` : `Missing: ${item.reason}`,
    }),
  );
  const dated = buildChecklist(tasks, {
    eventDate: context.input.date,
    today: context.today,
    teamSize: context.input.teamSize,
  });
  const late = dated
    .filter((task) => task.late)
    .map((task) =>
      finding({
        rule: "checklist.on-time",
        severity: "warning",
        ok: false,
        itemId: task.id,
        message: `"${task.title}" needs ${task.leadDays} days; it was due ${task.dueDate}. Start it today.`,
      }),
    );
  return [...mandatory, ...late];
}
