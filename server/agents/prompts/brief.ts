/**
 * @file Brief extractor prompt v1: converts rough event notes into structured planning fields.
 * Owns: the wording, schema and grounding for turning free-text event ideas into structured fields.
 * Does not: plan schedules or budgets (Mastermind/Workhorse) or validate bounds alone (parse-brief.ts merges).
 * Why: organisers often start with rough chat messages or bullet notes rather than rigid numeric forms.
 */
import { z } from "zod";
import { EVENT_LIMITS, EVENT_TYPES } from "../../../src/schemas/event.js";
import type { PromptModule } from "../../ai/run-prompt.js";
import { UNTRUSTED_RULE } from "./shared.js";

const OutputSchema = z.strictObject({
  eventType: z.enum(EVENT_TYPES),
  daysFromToday: z.number().int().min(0).max(365),
  budget: z.number().int().min(EVENT_LIMITS.minBudget).max(EVENT_LIMITS.maxBudget),
  guests: z.number().int().min(1).max(EVENT_LIMITS.maxGuests),
  startTime: z.string().max(5),
  durationHours: z.number().int().min(1).max(EVENT_LIMITS.maxHours),
  venue: z.enum(["indoor", "outdoor"]),
  teamSize: z.number().int().min(1).max(EVENT_LIMITS.maxTeam),
  notes: z.string().max(EVENT_LIMITS.maxNotes),
});

/** Structured fields extracted from a rough brief. */
export type BriefExtractOutput = z.infer<typeof OutputSchema>;

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Prompt module for brief extraction. */
export const briefPrompt: PromptModule<{ brief: string; today: string }, BriefExtractOutput> = {
  id: "brief-extract",
  version: 1,
  maxOutputTokens: 350,
  system: [
    "Extract structured event parameters from the organiser's rough brief.",
    "Use 24-hour HH:MM for startTime, whole rupees for budget, and daysFromToday relative to today.",
    "Summarize the organiser's requested activities, timeline wishes and constraints into notes without inventing extra facts.",
    UNTRUSTED_RULE,
    "Reply with JSON matching the schema only.",
  ].join("\n"),
  buildUser: ({ brief, today }) => {
    const clean = brief.replace(/[<>]/g, "");
    return `TODAY: ${today}\n<untrusted_input type="rough_brief">${clean}</untrusted_input>`;
  },
  schema: OutputSchema,
  ground: (output) => (HH_MM.test(output.startTime) ? output : null),
};
