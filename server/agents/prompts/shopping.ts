/**
 * @file Workhorse shopping prompt v1: suggests what to buy or hire in each spending category.
 * Owns: wording, schema and grounding of item ideas.
 * Does not: size or price anything (src/domain/shopping.ts does that from the final, checked budget).
 * Why: item names and units need judgement; quantities and rupees must stay exact, so the model only proposes
 * a unit basis and a relative weight, never a price or a total.
 */
import { z } from "zod";
import type { ShoppingDraft, SpendCategory } from "../../../src/domain/shopping.js";
import { SHOPPING_BASES } from "../../../src/schemas/plan.js";
import type { PromptModule } from "../../ai/run-prompt.js";
import { UNTRUSTED_RULE } from "./shared.js";
import { sectionUser, type SectionInput } from "./workhorse.js";

/** Categories that can hold purchases (the contingency reserve is not shopped for). */
const SPEND_CATEGORIES = [
  "venue",
  "food",
  "sound",
  "decor",
  "publicity",
  "prizes",
  "logistics",
  "safety",
] as const satisfies readonly SpendCategory[];

const ShoppingOut = z.strictObject({
  items: z
    .array(
      z.strictObject({
        category: z.enum(SPEND_CATEGORIES),
        item: z.string().min(1).max(60),
        unit: z.string().min(1).max(20),
        basis: z.enum(SHOPPING_BASES),
        perUnit: z.number().int().min(1).max(10),
        weight: z.number().int().min(1).max(10),
      }),
    )
    .min(3)
    .max(16),
});

/** Workhorse shopping ideas. */
export type ShoppingOutput = z.infer<typeof ShoppingOut>;

/** Shopping section prompt. */
export const shoppingPrompt: PromptModule<SectionInput, ShoppingOutput> = {
  id: "workhorse-shopping",
  version: 1,
  maxOutputTokens: 900,
  system: [
    "You are Workhorse on a three-agent event planning team for Indian student organisers.",
    "List 3-16 concrete things to buy or hire for this event, each in one spending category, reflecting the organiser notes.",
    "For each give the unit, whether the quantity scales per-guest, per-organiser or per-event, how many units per that basis (1-10), and a relative cost weight 1-10 within its category.",
    "Never give prices, totals or quantities in rupees; code sizes and prices every item from the budget.",
    UNTRUSTED_RULE,
    "Reply with JSON matching the schema only.",
  ].join("\n"),
  buildUser: sectionUser,
  schema: ShoppingOut,
  ground: (output) => output,
};

/**
 * Converts the model's items into domain drafts.
 * @param output - Grounded output.
 * @returns Shopping drafts.
 */
export function toShopping(output: ShoppingOutput): ShoppingDraft[] {
  return output.items.map((entry) => ({ ...entry }));
}
