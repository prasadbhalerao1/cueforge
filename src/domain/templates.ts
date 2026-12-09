/**
 * @file Default schedule segments and checklist tasks per event type.
 * Owns: the deterministic content used when the AI is unavailable, and the items code adds when one is missing.
 * Does not: date, assign or check tasks (checklist.ts and checks.ts do).
 * Why: the planner must still produce a complete, checked plan with no AI (SRS R10).
 */
import type { EventType } from "../schemas/event.js";
import type { MandatoryTag, TaskTag } from "../schemas/plan.js";

/** A checklist task before code assigns its date and owner. */
export interface TaskDraft {
  title: string;
  tag: TaskTag;
  leadDays: number;
}

/** Schedule segment title with its relative length. */
export interface SegmentDraft {
  title: string;
  weight: number;
}

/** Default task for every mandatory tag; lead days are typical booking/approval times. */
export const MANDATORY_TASKS: Record<MandatoryTag, TaskDraft> = {
  water: { title: "Arrange drinking water and dispensers", tag: "water", leadDays: 2 },
  "first-aid": {
    title: "Stock a first-aid kit and name a first-aid lead",
    tag: "first-aid",
    leadDays: 3,
  },
  // Campus and police permissions commonly take about two weeks.
  permission: {
    title: "Get written permission from the venue/college",
    tag: "permission",
    leadDays: 14,
  },
  security: {
    title: "Brief crowd marshals on entry, exits and emergencies",
    tag: "security",
    leadDays: 3,
  },
  "rain-plan": { title: "Book a tent or indoor backup for rain", tag: "rain-plan", leadDays: 7 },
  cake: { title: "Order the cake", tag: "cake", leadDays: 3 },
};

const general = (title: string, leadDays: number): TaskDraft => ({
  title,
  tag: "general",
  leadDays,
});

/** Tasks every event shares. */
const COMMON_TASKS: TaskDraft[] = [
  general("Book the venue and confirm the date in writing", 21),
  general("Agree the budget split with the team", 20),
  general("Confirm the food vendor and final headcount", 7),
  general("Day-before setup walk-through", 1),
  general("Settle vendor payments and collect receipts", 0),
];

/** Event-specific tasks. */
const TYPE_TASKS: Record<EventType, TaskDraft[]> = {
  fest: [
    general("Lock the event line-up and judges", 18),
    general("Launch publicity: posters and social posts", 14),
    general("Book sound system and stage lighting", 10),
    general("Buy prizes and print certificates", 5),
  ],
  workshop: [
    general("Confirm the speaker and session outline", 14),
    general("Open the registration form", 12),
    general("Print handouts and name tags", 4),
    general("Test projector, mic and Wi-Fi", 1),
  ],
  birthday: [
    general("Send invitations", 10),
    general("Buy return gifts", 4),
    general("Put up decorations", 1),
  ],
  other: [
    general("Share the plan and timings with all helpers", 5),
    general("Confirm equipment rentals", 7),
  ],
};

/** Default day plan per event type (weights are relative lengths). */
export const SEGMENTS: Record<EventType, SegmentDraft[]> = {
  fest: [
    { title: "Registration and entry", weight: 1 },
    { title: "Inauguration", weight: 1 },
    { title: "Competitions round 1", weight: 3 },
    { title: "Lunch break", weight: 1.5 },
    { title: "Competitions round 2", weight: 3 },
    { title: "Cultural performances", weight: 2 },
    { title: "Prize distribution and close", weight: 1 },
  ],
  workshop: [
    { title: "Check-in", weight: 1 },
    { title: "Session 1", weight: 3 },
    { title: "Tea break", weight: 1 },
    { title: "Hands-on session", weight: 3 },
    { title: "Q&A and feedback", weight: 1 },
  ],
  birthday: [
    { title: "Guests arrive", weight: 1 },
    { title: "Games and activities", weight: 2 },
    { title: "Cake cutting", weight: 1 },
    { title: "Dinner", weight: 2 },
    { title: "Wrap-up", weight: 1 },
  ],
  other: [
    { title: "Arrival", weight: 1 },
    { title: "Main programme", weight: 4 },
    { title: "Break", weight: 1 },
    { title: "Closing", weight: 1 },
  ],
};

/**
 * The default checklist for an event type (without mandatory items, which checks add as needed).
 * @param eventType - Event kind.
 * @returns Task drafts.
 */
export function templateTasks(eventType: EventType): TaskDraft[] {
  return [...COMMON_TASKS, ...TYPE_TASKS[eventType]];
}
