/**
 * @file Prompts for the review loop: Workhorse's budget patch after a send-back, and Devil's Advocate's risk review.
 * Owns: wording, schemas and grounding for revision and the single soft-risk review (SRS §11).
 * Does not: decide what failed (src/domain/checks.ts) or apply changes (agents/nodes.ts).
 * Why: revisions send only failing items + rule messages and get a small patch back; the AI review runs once and
 * every concern must point at a real plan item, so opinions stay tied to the plan and are labelled as unverified.
 */
import { z } from "zod";
import type { EventInput } from "../../../src/schemas/event.js";
import { BUDGET_CATEGORIES, type BudgetLine } from "../../../src/schemas/plan.js";
import type { PromptModule } from "../../ai/run-prompt.js";
import { UNTRUSTED_RULE, eventBlock } from "./shared.js";

/** What Workhorse gets back from Devil's Advocate. */
export interface PatchInput {
  event: EventInput;
  lines: BudgetLine[];
  issues: string[];
}

const PatchOut = z.strictObject({
  changes: z
    .array(z.strictObject({ category: z.enum(BUDGET_CATEGORIES), amount: z.number().int().min(0) }))
    .min(1)
    .max(6),
});

/** Budget patch. */
export type PatchOutput = z.infer<typeof PatchOut>;

/** Workhorse budget patch prompt. */
export const budgetPatchPrompt: PromptModule<PatchInput, PatchOutput> = {
  id: "workhorse-budget-patch",
  version: 1,
  maxOutputTokens: 300,
  system: [
    "You are Workhorse. Devil's Advocate sent your budget back with the ISSUES listed.",
    "Return only the categories whose amount changes, in whole rupees, so the issues are fixed and the total stays within budget_inr.",
    UNTRUSTED_RULE,
    "Reply with JSON matching the schema only.",
  ].join("\n"),
  buildUser: (input) =>
    `${eventBlock(input.event)}\nCURRENT: ${input.lines.map((line) => `${line.category}=${line.amount}`).join(", ")}\nISSUES:\n- ${input.issues.join("\n- ")}`,
  schema: PatchOut,
  ground: (output) => output,
};

/** A plan item the reviewer may comment on. */
export interface ReviewItem {
  id: string;
  text: string;
}

/** Input to the risk review. */
export interface ReviewInput {
  event: EventInput;
  items: ReviewItem[];
}

const ReviewOut = z.strictObject({
  concerns: z
    .array(z.strictObject({ itemId: z.string().max(40), text: z.string().min(1).max(200) }))
    .max(5),
});

/** Devil's Advocate concerns. */
export type ReviewOutput = z.infer<typeof ReviewOut>;

/** Devil's Advocate soft-risk review prompt. */
export const reviewPrompt: PromptModule<ReviewInput, ReviewOutput> = {
  id: "devils-advocate-review",
  version: 1,
  maxOutputTokens: 400,
  system: [
    "You are Devil's Advocate. Totals, clashes and deadlines are already checked by code; do not repeat them.",
    "Name up to 5 practical risks a first-time student organiser would miss (crowd flow, vendor delays, weather, power, accessibility).",
    "Each concern must reference one ITEM id exactly as given and be under 200 characters.",
    UNTRUSTED_RULE,
    "Reply with JSON matching the schema only.",
  ].join("\n"),
  buildUser: (input) =>
    `${eventBlock(input.event)}\nITEMS:\n${input.items.map((item) => `${item.id}: ${item.text}`).join("\n")}`,
  schema: ReviewOut,
  ground(output, input) {
    const ids = new Set(input.items.map((item) => item.id));
    return { concerns: output.concerns.filter((concern) => ids.has(concern.itemId)) };
  },
};
