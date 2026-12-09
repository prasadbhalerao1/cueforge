/**
 * @file Contract for the event the user wants planned.
 * Owns: the input shape, its limits and the field-level messages shown in the form and returned by the API.
 * Does not: judge feasibility or build a plan (src/domain does).
 * Why: the form and the API validate with one schema, so a value the UI accepts is never rejected later.
 */
import { z } from "./zod.js";

/** Event kinds with their own templates, budget weights and mandatory items. */
export const EVENT_TYPES = ["fest", "workshop", "birthday", "other"] as const;

/** Event kind. */
export type EventType = (typeof EVENT_TYPES)[number];

/** Readable names for each event kind. */
export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  fest: "College fest",
  workshop: "Workshop",
  birthday: "Birthday party",
  other: "Other event",
};

/** Upper bounds keep requests realistic for a student organiser and keep AI prompts small. */
export const EVENT_LIMITS = {
  minBudget: 500,
  maxBudget: 10_000_000,
  maxGuests: 5000,
  maxHours: 14,
  maxTeam: 50,
  maxNotes: 800,
} as const;

const MINUTES_PER_DAY = 24 * 60;

/** "HH:MM" in 24-hour time, e.g. "09:30". */
const TimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:30.");

/** What the user enters; dates are ISO "YYYY-MM-DD" in the organiser's local calendar. */
export const EventInputSchema = z
  .strictObject({
    eventType: z.enum(EVENT_TYPES, "Choose an event type."),
    date: z.iso.date("Choose a valid date."),
    budget: z
      .number("Enter your budget in rupees.")
      .int("Use whole rupees.")
      .min(EVENT_LIMITS.minBudget, `Budget must be at least ₹${EVENT_LIMITS.minBudget}.`)
      .max(EVENT_LIMITS.maxBudget, "Budget is above what this planner supports."),
    guests: z
      .number("Enter the number of guests.")
      .int("Use a whole number of guests.")
      .min(1, "At least one guest is needed.")
      .max(EVENT_LIMITS.maxGuests, `Up to ${EVENT_LIMITS.maxGuests} guests are supported.`),
    startTime: TimeSchema,
    durationHours: z
      .number("Enter how long the event runs.")
      .int("Use whole hours.")
      .min(1, "The event must run at least 1 hour.")
      .max(EVENT_LIMITS.maxHours, `Single-day events up to ${EVENT_LIMITS.maxHours} hours.`),
    venue: z.enum(["indoor", "outdoor"], "Choose indoor or outdoor."),
    teamSize: z
      .number("Enter your team size.")
      .int("Use a whole number.")
      .min(1, "At least one organiser is needed.")
      .max(EVENT_LIMITS.maxTeam, `Up to ${EVENT_LIMITS.maxTeam} organisers.`),
    notes: z
      .string()
      .trim()
      .max(EVENT_LIMITS.maxNotes, `Keep notes under ${EVENT_LIMITS.maxNotes} characters.`),
  })
  .refine((input) => endsBeforeMidnight(input.startTime, input.durationHours), {
    error: "The event must finish by midnight.",
    path: ["durationHours"],
  });

/** Validated event input. */
export type EventInput = z.infer<typeof EventInputSchema>;

/** Request body for converting a rough event brief into structured fields. */
export const BriefParseRequestSchema = z.strictObject({
  brief: z
    .string()
    .trim()
    .min(5, "Write a short description of your event.")
    .max(EVENT_LIMITS.maxNotes, `Keep the brief under ${EVENT_LIMITS.maxNotes} characters.`),
});

/** Response body from `/api/parse-brief`. */
export const BriefParseResponseSchema = z.strictObject({
  event: EventInputSchema,
  source: z.enum(["ai", "fallback"]),
});

/** Parsed brief result. */
export type BriefParseResponse = z.infer<typeof BriefParseResponseSchema>;

/**
 * Whether an event starting at `start` and lasting `hours` ends on the same day.
 * @param start - "HH:MM" start time.
 * @param hours - Duration in hours.
 * @returns True when the end is at or before midnight.
 */
function endsBeforeMidnight(start: string, hours: number): boolean {
  const [h = 0, m = 0] = start.split(":").map(Number);
  return h * 60 + m + hours * 60 <= MINUTES_PER_DAY;
}
