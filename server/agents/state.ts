/**
 * @file LangGraph state for one planning run.
 * Owns: the channels nodes read and write (focus, draft, findings, fixes, issues, revisions, plan).
 * Does not: run nodes or decide routing (graph.ts).
 * Why: an explicit typed state makes the Mastermind → Workhorse → Devil's Advocate loop inspectable and testable.
 */
import { Annotation } from "@langchain/langgraph";
import type { Draft } from "../../src/domain/checks.js";
import type { ShoppingDraft } from "../../src/domain/shopping.js";
import type { Finding, Plan } from "../../src/schemas/plan.js";

/** Graph state definition. */
export const PlanStateAnnotation = Annotation.Root({
  /** Mastermind's focus line per step id. */
  focus: Annotation<Record<string, string>>(),
  /** Current draft (sections may come from AI or the template). */
  draft: Annotation<Draft>(),
  /** How many of the four Workhorse sections the AI drafted. */
  aiSections: Annotation<number>(),
  /** Workhorse's shopping ideas; code sizes and prices them against the final budget. */
  shopping: Annotation<ShoppingDraft[]>(),
  /** Latest code-check results. */
  findings: Annotation<Finding[]>(),
  /** Every fix code made, across rounds. */
  fixes: Annotation<Finding[]>({
    reducer: (left, right) => [...left, ...right],
    default: () => [],
  }),
  /** Blocking issues code could not fix, as messages for Workhorse. */
  issues: Annotation<string[]>(),
  /** True when Devil's Advocate sent this round back to Workhorse. */
  sendBack: Annotation<boolean>(),
  /** Send-backs so far. */
  revisions: Annotation<number>(),
  /** Final plan once `finalize` ran. */
  plan: Annotation<Plan | undefined>(),
});

/** Full state. */
export type PlanState = typeof PlanStateAnnotation.State;

/** Partial update a node returns. */
export type PlanUpdate = typeof PlanStateAnnotation.Update;
