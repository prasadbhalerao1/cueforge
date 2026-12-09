/**
 * @file Mastermind and Workhorse first-draft graph nodes.
 * Owns: running their prompts, falling back to the template per section, and announcing progress.
 * Does not: check or repair drafts (devils-advocate.ts), revise (revise.ts) or assemble the plan (finalize.ts).
 * Why: each section falls back on its own, so one failed AI call never costs the user the whole plan.
 */
import { templateDraft } from "../../src/domain/plan-builder.js";
import { runPrompt, type PromptModule } from "../ai/run-prompt.js";
import { canUseAi, type AgentDeps } from "./deps.js";
import { mastermindPrompt } from "./prompts/mastermind.js";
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
  const focus = Object.fromEntries(result.value.steps.map((entry) => [entry.step, entry.focus]));
  const assumptions = result.value.assumptions.length
    ? ` Assumes: ${result.value.assumptions.join("; ")}`
    : "";
  deps.emit({
    type: "step",
    agent: "mastermind",
    status: "done",
    text: `Assigned ${result.value.steps.map((s) => s.step).join(", ")}.${assumptions}`.slice(
      0,
      300,
    ),
    mode: "ai",
  });
  return { focus };
}

/**
 * Workhorse first pass: drafts the three sections in parallel, each with its own template fallback.
 * @param state - Graph state.
 * @param deps - Agent dependencies.
 * @returns Draft and how many sections the AI wrote.
 */
export async function workhorseDraftNode(state: PlanState, deps: AgentDeps): Promise<PlanUpdate> {
  deps.emit({
    type: "step",
    agent: "workhorse",
    status: "working",
    text: "Drafting schedule, budget and checklist in parallel…",
    mode: "ai",
  });
  const template = templateDraft(deps.input);
  const useAi = canUseAi(deps, 3);
  const section = <T>(name: string, task: Promise<T | undefined>, fallback: T) =>
    task.then((value) => {
      deps.emit({
        type: "step",
        agent: "workhorse",
        status: "done",
        text: `${name} ${value ? "drafted" : "taken from the template"}.`,
        mode: value ? "ai" : "template",
      });
      return { value: value ?? fallback, ai: value !== undefined };
    });
  const ask = <I, O, R>(prompt: PromptModule<I, O>, input: I, convert: (o: O) => R) =>
    useAi
      ? runPrompt(deps.run, prompt, input).then((r) => (r.ok ? convert(r.value) : undefined))
      : Promise.resolve(undefined);
  const input = (step: string) => ({
    event: deps.input,
    focus: state.focus[step] ?? DEFAULT_FOCUS,
  });
  const [schedule, budget, tasks] = await Promise.all([
    section("Schedule", ask(schedulePrompt, input("schedule"), toSchedule), template.schedule),
    section("Budget", ask(budgetPrompt, input("budget"), toBudget), template.budget),
    section("Checklist", ask(checklistPrompt, input("checklist"), toTasks), template.tasks),
  ]);
  const aiSections = [schedule, budget, tasks].filter((part) => part.ai).length;
  return {
    draft: { schedule: schedule.value, budget: budget.value, tasks: tasks.value },
    aiSections,
  };
}
