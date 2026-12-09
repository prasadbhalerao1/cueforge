/**
 * @file Mastermind and Workhorse first-draft graph nodes.
 * Owns: running their prompts, falling back to the template per section, and announcing progress with previews.
 * Does not: check or repair drafts (devils-advocate.ts), revise (revise.ts) or assemble the plan (finalize.ts).
 * Why: each section falls back on its own, so one failed AI call never costs the user the whole plan.
 */
import { templateDraft } from "../../src/domain/plan-builder.js";
import { runPrompt, type PromptModule } from "../ai/run-prompt.js";
import { canUseAi, type AgentDeps } from "./deps.js";
import { budgetPreview, clip, schedulePreview, shoppingPreview, tasksPreview } from "./previews.js";
import { mastermindPrompt, type MastermindOutput } from "./prompts/mastermind.js";
import { shoppingPrompt, toShopping } from "./prompts/shopping.js";
import {
  budgetPrompt,
  checklistPrompt,
  schedulePrompt,
  toBudget,
  toSchedule,
  toTasks,
} from "./prompts/workhorse.js";
import type { PlanState, PlanUpdate } from "./state.js";

/** Focus used when Mastermind could not run. */
const DEFAULT_FOCUS = "Use the standard template for this event type.";

/** Workhorse sections drafted in parallel (schedule, budget, checklist, shopping). */
const WORKHORSE_SECTIONS = 4;

/** Which agent each Mastermind step goes to. */
const STEP_OWNER: Record<MastermindOutput["steps"][number]["step"], string> = {
  schedule: "Workhorse",
  budget: "Workhorse",
  checklist: "Workhorse",
  "risk-review": "Devil's Advocate",
};

/**
 * Mastermind: splits the work into steps and assigns them.
 * @param deps - Agent dependencies.
 * @returns Focus notes per section.
 */
export async function mastermindNode(deps: AgentDeps): Promise<PlanUpdate> {
  deps.emit({
    type: "step",
    agent: "mastermind",
    status: "working",
    text: "Breaking the event into steps…",
    mode: "ai",
  });
  const result = canUseAi(deps)
    ? await runPrompt(deps.run, mastermindPrompt, deps.input)
    : undefined;
  if (!result?.ok) {
    deps.emit({
      type: "step",
      agent: "mastermind",
      status: "done",
      text: "Assigned schedule, budget and checklist to Workhorse (standard steps).",
      mode: "template",
    });
    return { focus: {}, aiSections: 0 };
  }
  const { steps, assumptions } = result.value;
  deps.emit({
    type: "step",
    agent: "mastermind",
    status: "done",
    text: `Assigned ${steps.map((s) => s.step).join(", ")}.`,
    mode: "ai",
    items: clip([
      ...steps.map((s) => `${STEP_OWNER[s.step]} · ${s.step}: ${s.focus}`),
      ...assumptions.map((a) => `Assumes: ${a}`),
    ]),
  });
  return { focus: Object.fromEntries(steps.map((entry) => [entry.step, entry.focus])) };
}

/** One Workhorse section: its name, template fallback and how to preview it. */
interface SectionSpec<T> {
  name: string;
  fallback: T;
  preview: (value: T) => string[];
}

/**
 * Helpers for one Workhorse pass: `ask` runs a prompt when AI is allowed, `section` announces the result with a
 * preview and falls back to the template when the AI produced nothing.
 * @param deps - Agent dependencies.
 * @param useAi - Whether this pass may call the model.
 * @returns The two helpers.
 */
function sectionTools(deps: AgentDeps, useAi: boolean) {
  const section = <T>(spec: SectionSpec<T>, task: Promise<T | undefined>) =>
    task.then((value) => {
      const result = value ?? spec.fallback;
      deps.emit({
        type: "step",
        agent: "workhorse",
        status: "done",
        text: `${spec.name} ${value ? "drafted" : "taken from the template"}.`,
        mode: value ? "ai" : "template",
        items: spec.preview(result),
      });
      return { value: result, ai: value !== undefined };
    });
  const ask = <I, O, R>(prompt: PromptModule<I, O>, input: I, convert: (o: O) => R) =>
    useAi
      ? runPrompt(deps.run, prompt, input).then((r) => (r.ok ? convert(r.value) : undefined))
      : Promise.resolve(undefined);
  return { section, ask };
}

/**
 * Workhorse first pass: drafts the four sections in parallel, each with its own template fallback.
 * @param state - Graph state.
 * @param deps - Agent dependencies.
 * @returns Draft, shopping ideas and how many sections the AI wrote.
 */
export async function workhorseDraftNode(state: PlanState, deps: AgentDeps): Promise<PlanUpdate> {
  deps.emit({
    type: "step",
    agent: "workhorse",
    status: "working",
    text: "Drafting schedule, budget, checklist and shopping list in parallel…",
    mode: "ai",
  });
  const template = templateDraft(deps.input);
  const { section, ask } = sectionTools(deps, canUseAi(deps, WORKHORSE_SECTIONS));
  const input = (step: string) => ({
    event: deps.input,
    focus: state.focus[step] ?? DEFAULT_FOCUS,
  });
  const [schedule, budget, tasks, shopping] = await Promise.all([
    section(
      { name: "Schedule", fallback: template.schedule, preview: schedulePreview },
      ask(schedulePrompt, input("schedule"), toSchedule),
    ),
    section(
      { name: "Budget", fallback: template.budget, preview: budgetPreview },
      ask(budgetPrompt, input("budget"), toBudget),
    ),
    section(
      { name: "Checklist", fallback: template.tasks, preview: tasksPreview },
      ask(checklistPrompt, input("checklist"), toTasks),
    ),
    section(
      { name: "Shopping list", fallback: [], preview: shoppingPreview },
      ask(shoppingPrompt, input("budget"), toShopping),
    ),
  ]);
  return {
    draft: { schedule: schedule.value, budget: budget.value, tasks: tasks.value },
    shopping: shopping.value,
    aiSections: [schedule, budget, tasks, shopping].filter((part) => part.ai).length,
  };
}
