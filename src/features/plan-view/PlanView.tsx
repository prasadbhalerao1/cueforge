/**
 * @file The finished plan as a document: summary bar, tabs (schedule, budget, shopping, checklist, checks, quantities),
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
import { ChecklistView } from "./ChecklistView.tsx";
import { ExportBar } from "./ExportBar.tsx";
import { PlanSummary } from "./PlanSummary.tsx";
import { BudgetView, ScheduleView } from "./SectionViews.tsx";
import { ShoppingView } from "./ShoppingView.tsx";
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
  return (
    <section aria-labelledby="plan-title" className="card p-5 sm:p-6">
      <h2 id="plan-title" ref={heading} tabIndex={-1} className="text-2xl font-semibold">
        Your plan is ready
      </h2>
      <PlanSummary plan={view.plan} stats={result.stats} />
      <Tabs.Root defaultValue="schedule" className="mt-4">
        <Tabs.List aria-label="Plan sections" className="flex flex-wrap gap-1">
          {["schedule", "budget", "shopping", "checklist", "checks", "quantities"].map((tab) => (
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
          <Tabs.Content value="shopping">
            <ShoppingView plan={view.plan} />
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
