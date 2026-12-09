/**
 * @file Mastermind prompt v1: breaks the event into steps, assigns each to an agent and states assumptions.
 * Owns: the wording, schema and grounding for the planning step.
 * Does not: draft any plan content (Workhorse) or compute numbers (src/domain).
 * Why: the brief's "breaks the task into steps and assigns them"; output is ids plus short focus notes (SRS §11).
 */
import { z } from "zod";
import type { EventInput } from "../../../src/schemas/event.js";
import type { PromptModule } from "../../ai/run-prompt.js";
import { UNTRUSTED_RULE, eventBlock } from "./shared.js";

/** Steps Mastermind may plan; sections go to Workhorse, the review to Devil's Advocate. */
const STEP_IDS = ["schedule", "budget", "checklist", "risk-review"] as const;

/** Sections Workhorse must draft for a usable plan. */
const REQUIRED_STEPS = ["schedule", "budget", "checklist"];

const OutputSchema = z.strictObject({
  steps: z.array(z.strictObject({ step: z.enum(STEP_IDS), focus: z.string().max(160) })).max(6),
  assumptions: z.array(z.string().max(140)).max(3),
});

/** Mastermind's plan of work. */
export type MastermindOutput = z.infer<typeof OutputSchema>;

/** Mastermind prompt module. */
export const mastermindPrompt: PromptModule<EventInput, MastermindOutput> = {
  id: "mastermind",
  version: 1,
  maxOutputTokens: 400,
  system: [
    "You are Mastermind, the lead of a three-agent event planning team for Indian student organisers.",
    "Break the event into steps from this list only: schedule, budget, checklist, risk-review.",
    "For each step write one focus line (max 160 chars) telling the worker what matters most for THIS event.",
    "List up to 3 assumptions you made (for example meal times or crowd flow). Never invent numbers.",
    UNTRUSTED_RULE,
    "Reply with JSON matching the schema only.",
  ].join("\n"),
  buildUser: (input) => eventBlock(input),
  schema: OutputSchema,
  ground(output) {
    const seen = new Set<string>();
    const steps = output.steps.filter((entry) => !seen.has(entry.step) && seen.add(entry.step));
    return REQUIRED_STEPS.every((step) => seen.has(step)) ? { ...output, steps } : null;
  },
};
