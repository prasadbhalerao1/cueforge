/**
 * @file The finished plan as a document: summary bar, tabs (schedule, budget, checklist, checks, quantities),
 * what-if sliders and exports.
 * Owns: tab layout and the what-if view state.
 * Does not: compute anything (src/domain) or fetch (use-plan-run.ts).
 * States: AI plan, template plan (labelled), what-if changed. A11y: Radix Tabs (arrow keys), summary heading receives
 * focus when the plan arrives, labels in words.
 */
import * as Tabs from "@radix-ui/react-tabs";
import { useEffect, useRef, useState } from "react";
import { whatIf, type WhatIfChange } from "../../domain/what-if.ts";
import type { EventInput } from "../../schemas/event.ts";
import type { PlanEvent } from "../../schemas/stream.ts";
import { InstantFacts } from "../instant/InstantFacts.tsx";
import { ChecksView } from "./ChecksView.tsx";
import { ExportBar } from "./ExportBar.tsx";
import { BudgetView, ChecklistView, ScheduleView } from "./SectionViews.tsx";
import { WhatIf } from "./WhatIf.tsx";

/** Props for {@link PlanView}. */
export interface PlanViewProps {
  result: PlanEvent;
  input: EventInput;
  today: string;
  onDelete: () => void;
}

const TAB_CLASS =
  "min-h-11 rounded-lg px-3 text-sm data-[state=active]:bg-accent data-[state=active]:text-accent-ink";

/**
 * Plan document.
 * @param props - Plan event, input, today and delete handler.
 * @returns Plan view.
 */
export function PlanView({ result, input, today, onDelete }: PlanViewProps) {
  const base = { guests: input.guests, budget: input.budget };
  const [value, setValue] = useState<WhatIfChange>(base);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [result]);
  const view =
    value.guests === base.guests && value.budget === base.budget
      ? { input, plan: result.plan, changed: [] }
      : whatIf(result.plan, { input, change: value, today });
  const code = view.plan.findings.filter((f) => f.lane === "code");
  const fixes = code.filter((f) => f.status === "fixed").length;
  const ai = view.plan.findings.filter((f) => f.lane === "ai").length;
  const open = code.filter((f) => f.status === "fail").length;
  return (
    <section
      aria-labelledby="plan-title"
      className="rounded-[var(--radius-card)] border border-border bg-surface p-5"
    >
      <h2 id="plan-title" ref={heading} tabIndex={-1} className="text-xl font-semibold">
        Your plan is ready
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        {code.length - open - fixes} checks passed · {fixes} fixed by code ·{" "}
        {result.stats.revisions} sent back · {open} need you · {ai} AI concerns ·{" "}
        {result.plan.source === "ai"
          ? `drafted by AI in ${(result.stats.ms / 1000).toFixed(1)} s with ${result.stats.aiCalls} calls${result.stats.cached ? " (cached)" : ""}`
          : "AI unavailable: built from the template, same checks applied"}
      </p>
      <Tabs.Root defaultValue="schedule" className="mt-4">
        <Tabs.List aria-label="Plan sections" className="flex flex-wrap gap-1">
          {["schedule", "budget", "checklist", "checks", "quantities"].map((tab) => (
            <Tabs.Trigger key={tab} value={tab} className={`${TAB_CLASS} capitalize`}>
              {tab}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="mt-4">
          <Tabs.Content value="schedule">
            <ScheduleView plan={view.plan} />
          </Tabs.Content>
          <Tabs.Content value="budget">
            <BudgetView plan={view.plan} />
          </Tabs.Content>
          <Tabs.Content value="checklist">
            <ChecklistView plan={view.plan} eventDate={input.date} />
          </Tabs.Content>
          <Tabs.Content value="checks">
            <ChecksView plan={view.plan} />
          </Tabs.Content>
          <Tabs.Content value="quantities">
            <InstantFacts input={view.input} onTradeOff={undefined} />
          </Tabs.Content>
        </div>
      </Tabs.Root>
      <div className="mt-5 space-y-4">
        <WhatIf base={base} value={value} changed={view.changed} onChange={setValue} />
        <ExportBar plan={view.plan} onDelete={onDelete} />
      </div>
    </section>
  );
}
