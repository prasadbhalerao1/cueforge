/**
 * @file Empty state beside the form: who the three agents are and what the plan will contain.
 * Owns: the first-visit explanation.
 * Does not: run anything.
 * States: shown until the first plan request. A11y: headed section, icons decorative.
 */
import { AGENTS, AGENT_LABELS } from "../../schemas/stream.ts";
import { AGENT_META } from "../agent-theatre/agent-meta.ts";

/**
 * How it works.
 * @returns Explanation card.
 */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="card p-5 sm:p-6">
      <p className="eyebrow">How it works</p>
      <h2 id="how-title" className="mt-1 text-2xl font-semibold">
        Who checks your plan?
      </h2>
      <ol className="mt-5 space-y-4">
        {AGENTS.map((agent, index) => {
          const { Icon, role, tone } = AGENT_META[agent];
          return (
            <li key={agent} className="flex gap-4">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-bg ${tone}`}>
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span>
                <span className="block font-semibold">
                  {index + 1}. {AGENT_LABELS[agent]}
                </span>
                <span className="text-sm text-ink-muted">{role}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 rounded-xl bg-bg p-4 text-sm text-ink-muted">
        You get a timed schedule, a budget split that adds up exactly, and a checklist with a due
        date and owner for every task. Choose an example to fill out the form, or enter your own
        event.
      </p>
    </section>
  );
}
