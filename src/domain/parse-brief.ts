/**
 * @file Deterministic brief-to-EventInput extractor and AI-merge helper.
 * Owns: extracting event type, date, budget, guests, timing, venue and team size from plain text, plus clamping
 * AI-extracted fields into a valid EventInput.
 * Does not: call any model or use the system clock (receives `today`).
 * Why: organisers can paste rough event ideas and timelines whether the AI is available or offline.
 */
import {
  EVENT_LIMITS,
  EventInputSchema,
  type EventInput,
  type EventType,
} from "../schemas/event.js";
import { addDays } from "./time.js";

const DEFAULT_BUDGET = 15_000;
const DEFAULT_GUESTS = 40;
const DEFAULT_DURATION = 4;
const DEFAULT_TEAM = 3;
const DEFAULT_DAYS_OUT = 14;
const HOURS_PER_DAY = 24;
const LAKH = 100_000;
const THOUSAND = 1000;
const PM_OFFSET = 12;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Math.round(value)));

function detectType(lower: string): EventType {
  if (/\b(fest|hackathon|symposium|cultural)\b/.test(lower)) return "fest";
  if (/\b(workshop|bootcamp|seminar|training|session)\b/.test(lower)) return "workshop";
  if (/\b(birthday|bday|cake)\b/.test(lower)) return "birthday";
  return "other";
}

function detectBudget(lower: string): number {
  const scaled = /(\d+(?:\.\d+)?)\s*(lakhs?|k)\b/.exec(lower);
  if (scaled?.[1] && scaled[2]) {
    const unit = scaled[2].startsWith("l") ? LAKH : THOUSAND;
    return clamp(Number(scaled[1]) * unit, EVENT_LIMITS.minBudget, EVENT_LIMITS.maxBudget);
  }
  const direct = /(?:₹|\b(?:rs\.?|inr|budget(?:\s+of|\s+is|:)?))\s*([\d,]+)/.exec(lower);
  if (direct?.[1]) {
    return clamp(
      Number(direct[1].replaceAll(",", "")),
      EVENT_LIMITS.minBudget,
      EVENT_LIMITS.maxBudget,
    );
  }
  return DEFAULT_BUDGET;
}

function detectDate(lower: string, today: string): string {
  const iso = /\b(\d{4}-\d{2}-\d{2})\b/.exec(lower)?.[1];
  if (iso && iso >= today) return iso;
  if (/\btomorrow\b/.test(lower)) return addDays(today, 1);
  if (/\bnext week\b/.test(lower)) return addDays(today, 7);
  const weeks = /\b(\d+)\s*weeks?\b/.exec(lower)?.[1];
  if (weeks) return addDays(today, Number(weeks) * 7);
  const days = /\bin\s+(\d+)\s*days?\b/.exec(lower)?.[1];
  if (days) return addDays(today, Number(days));
  return addDays(today, DEFAULT_DAYS_OUT);
}

function to24Hour(hour: number, meridiem: string): number {
  const pm = meridiem.toLowerCase() === "pm";
  if (hour === PM_OFFSET) return pm ? PM_OFFSET : 0;
  return clamp(pm ? hour + PM_OFFSET : hour, 0, HOURS_PER_DAY - 1);
}

function detectStartTime(lower: string): string {
  const match = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(lower);
  if (match?.[1] && match[3]) {
    const hour = to24Hour(Number(match[1]), match[3]);
    const min = clamp(Number(match[2] ?? "0"), 0, 59);
    return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  if (match?.[4] && match[5]) {
    return `${match[4].padStart(2, "0")}:${match[5]}`;
  }
  if (/\bevening\b/.test(lower)) return "17:00";
  return "10:00";
}

function fitDuration(startTime: string, hours: number): number {
  const [h = 0, m = 0] = startTime.split(":").map(Number);
  const remaining = Math.floor((HOURS_PER_DAY * 60 - (h * 60 + m)) / 60);
  return clamp(hours, 1, Math.min(EVENT_LIMITS.maxHours, Math.max(1, remaining)));
}

function detectDuration(lower: string, startTime: string): number {
  const match = /\b(\d+)\s*(?:hours?|hrs?|h)\b/.exec(lower)?.[1];
  return fitDuration(startTime, match ? Number(match) : DEFAULT_DURATION);
}

/**
 * Extracts structured event fields from rough text using deterministic rules.
 * @param brief - Organiser's rough description or timeline notes.
 * @param today - Local calendar date ("YYYY-MM-DD").
 * @returns Validated EventInput with original brief preserved in `notes`.
 * @example parseBriefFallback("Workshop in 2 weeks, 40 guests, ₹15k", "2026-12-09")
 */
export function parseBriefFallback(brief: string, today: string): EventInput {
  const clean = brief.trim().slice(0, EVENT_LIMITS.maxNotes);
  const lower = clean.toLowerCase();
  const guestsMatch = /\b(\d+)\s*(?:guests?|people|attendees?|participants?|students?|pax)\b/.exec(
    lower,
  )?.[1];
  const teamMatch = /\b(\d+)\s*(?:volunteers?|organisers?|organizers?|helpers?|team)\b/.exec(
    lower,
  )?.[1];
  const startTime = detectStartTime(lower);
  return EventInputSchema.parse({
    eventType: detectType(lower),
    date: detectDate(lower, today),
    budget: detectBudget(lower),
    guests: clamp(guestsMatch ? Number(guestsMatch) : DEFAULT_GUESTS, 1, EVENT_LIMITS.maxGuests),
    startTime,
    durationHours: detectDuration(lower, startTime),
    venue: /\b(outdoor|lawn|terrace|garden|rooftop|ground|open air)\b/.test(lower)
      ? "outdoor"
      : "indoor",
    teamSize: clamp(teamMatch ? Number(teamMatch) : DEFAULT_TEAM, 1, EVENT_LIMITS.maxTeam),
    notes: clean,
  });
}

/**
 * Merges AI-extracted fields with deterministic defaults, enforcing every schema bound.
 * @param extracted - Partial fields returned by the extractor prompt.
 * @param brief - Original user brief for fallback and notes preservation.
 * @param today - Local calendar date ("YYYY-MM-DD").
 * @returns Validated EventInput.
 */
export function mergeExtractedEvent(
  extracted: Partial<EventInput> & { daysFromToday?: number },
  brief: string,
  today: string,
): EventInput {
  const fallback = parseBriefFallback(brief, today);
  const { daysFromToday, ...rest } = extracted;
  const date =
    typeof daysFromToday === "number"
      ? addDays(today, clamp(daysFromToday, 0, 365))
      : rest.date && rest.date >= today
        ? rest.date
        : fallback.date;
  const startTime = rest.startTime ?? fallback.startTime;
  const cleanNotes = rest.notes?.trim();
  const candidate = {
    ...fallback,
    ...rest,
    date,
    startTime,
    durationHours: fitDuration(startTime, rest.durationHours ?? fallback.durationHours),
    notes: (cleanNotes && cleanNotes.length > 0 ? cleanNotes : fallback.notes).slice(
      0,
      EVENT_LIMITS.maxNotes,
    ),
  };
  const checked = EventInputSchema.safeParse(candidate);
  return checked.success ? checked.data : fallback;
}
