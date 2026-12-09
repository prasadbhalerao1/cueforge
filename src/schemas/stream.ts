/**
 * @file Contract for the NDJSON event stream of POST /api/plan.
 * Owns: every event the agents emit while planning, and the final plan event.
 * Does not: decide when events happen (server/agents does) or how they look (src/features does).
 * Why: the UI validates each line, so a malformed or unexpected event is shown as an error, never rendered blindly.
 */
import { z } from "./zod.js";
import { PlanSchema } from "./plan.js";

/** The three agents. */
export const AGENTS = ["mastermind", "workhorse", "devils-advocate"] as const;

/** Agent id. */
export type AgentId = (typeof AGENTS)[number];

/** Readable agent names. */
export const AGENT_LABELS: Record<AgentId, string> = {
  mastermind: "Mastermind",
  workhorse: "Workhorse",
  "devils-advocate": "Devil's Advocate",
};

/** Most work items shown under one step; the full result is in the plan. */
export const MAX_STEP_ITEMS = 12;

/** An agent started or finished a step; `items` previews what it actually produced. */
const StepEventSchema = z.strictObject({
  type: z.literal("step"),
  agent: z.enum(AGENTS),
  status: z.enum(["working", "done"]),
  text: z.string().max(300),
  mode: z.enum(["ai", "template"]),
  items: z.array(z.string().max(160)).max(MAX_STEP_ITEMS).optional(),
});

/** Devil's Advocate sent work back to Workhorse. */
const SentBackEventSchema = z.strictObject({
  type: z.literal("sent-back"),
  round: z.number().int().min(1),
  rule: z.string().max(60),
  message: z.string().max(300),
});

/** Code fixed something itself, with before → after in the message. */
const FixedEventSchema = z.strictObject({
  type: z.literal("fixed"),
  round: z.number().int().min(0),
  rule: z.string().max(60),
  message: z.string().max(300),
});

/** Planning finished. */
export const PlanEventSchema = z.strictObject({
  type: z.literal("plan"),
  plan: PlanSchema,
  stats: z.strictObject({
    aiCalls: z.number().int().min(0),
    revisions: z.number().int().min(0),
    ms: z.number().int().min(0),
    cached: z.boolean(),
  }),
});

/** Planning failed after the stream started. */
const ErrorEventSchema = z.strictObject({ type: z.literal("error"), message: z.string().max(300) });

/** Any stream line. */
export const StreamEventSchema = z.discriminatedUnion("type", [
  StepEventSchema,
  SentBackEventSchema,
  FixedEventSchema,
  PlanEventSchema,
  ErrorEventSchema,
]);

/** One stream event. */
export type StreamEvent = z.infer<typeof StreamEventSchema>;

/** The final plan event. */
export type PlanEvent = z.infer<typeof PlanEventSchema>;
