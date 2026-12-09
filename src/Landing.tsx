/**
 * @file Public introduction and sample workshop run sheet.
 * Owns: the landing promise, example tickets and illustrated handoff.
 * Does not: start a planning run or read saved events.
 * Why: organisers can inspect an example before sharing event details.
 * States: static preview. A11y: headed sections and ordinary navigation links.
 */
import { useEffect, useRef } from "react";
import { observeReview } from "./lib/public-page.ts";
import { ArrowUpRight, CornerDownLeft } from "lucide-react";
import { templateDraft } from "./domain/plan-builder.ts";
import { buildExamples } from "./features/plan-form/examples.ts";
import { ScheduleView } from "./features/plan-view/SectionViews.tsx";
import { LaneEntry } from "./features/agent-theatre/LaneEntry.tsx";
import { AGENT_LABELS, type StreamEvent } from "./schemas/stream.ts";

const tickets = buildExamples("2026-01-01");
const workshop = tickets.find((ticket) => ticket.id === "workshop");
const trail: StreamEvent[] = [
  {
    type: "step",
    agent: "mastermind",
    mode: "ai",
    status: "done",
    text: "Assign the run sheet, budget and checklist.",
  },
  {
    type: "step",
    agent: "workhorse",
    mode: "ai",
    status: "done",
    text: "Draft the sessions and split the budget.",
  },
  {
    type: "sent-back",
    round: 1,
    rule: "budget.food-per-guest",
    message: "₹40 per guest falls below the workshop’s ₹60 food allowance.",
  },
  {
    type: "step",
    agent: "workhorse",
    mode: "ai",
    status: "done",
    text: "Food for 40 guests: ₹1,600 → ₹2,400.",
  },
];

/**
 * App-window preview of a sample workshop schedule.
 * @returns Preview card.
 */
function SamplePreview() {
  if (!workshop) return null;
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-bg/60 px-5 py-3 text-xs text-ink-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="size-2 rounded-full bg-border" />
            <span className="size-2 rounded-full bg-border" />
            <span className="size-2 rounded-full bg-border" />
          </span>
          Sample run sheet
        </span>
        <span className="font-mono">WORKSHOP</span>
      </div>
      <div className="p-6">
        <h2 className="text-2xl font-semibold">Intro to Git</h2>
        <p className="mb-4 text-sm text-ink-muted">{workshop.summary}</p>
        <div className="preview-steps">
          <ScheduleView plan={templateDraft(workshop.input)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-bg/60 px-5 py-2.5 font-mono text-xs text-ink-muted">
        <span>5 blocks · 0 clashes</span>
        <span>₹15,000 exact split</span>
      </div>
    </section>
  );
}

/**
 * Public event-planning introduction.
 * @returns Landing content.
 */
export function Landing() {
  const review = useRef<HTMLOListElement>(null);
  useEffect(() => observeReview(review.current), []);
  return (
    <>
      <section className="hero grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="eyebrow">Fests, workshops &amp; parties</p>
          <h1 className="my-5 text-[clamp(2.5rem,6vw,5.25rem)] leading-[0.99] font-semibold">
            From guest list to run sheet.
          </h1>
          <p className="max-w-md text-lg text-ink-muted">
            Give three agents your date, headcount and budget. Get a timed schedule, a budget that
            adds up and a checklist your team can share.
          </p>
          <a
            href="/plan"
            className="group mt-7 inline-flex min-h-12 items-center gap-4 rounded-xl bg-accent px-5 font-medium text-accent-ink transition-[box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-lg"
          >
            Plan an event{" "}
            <ArrowUpRight
              aria-hidden="true"
              size={16}
              strokeWidth={1.5}
              className="transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </div>
        <SamplePreview />
      </section>
      <section className="border-t border-border py-8">
        <h2 className="mb-5 text-2xl font-semibold">Example review round</h2>
        <ol ref={review} data-review="" className="review grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trail.map((event, index) => (
            <li key={index} className="border-t border-border pt-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {event.type === "step" ? AGENT_LABELS[event.agent] : "Devil’s Advocate"}
                </h3>
                <span className="font-mono text-xs text-ink-muted">0{index + 1}</span>
              </div>
              <ul>
                <LaneEntry event={event} />
              </ul>
            </li>
          ))}
        </ol>
      </section>
      <section className="border-t border-border py-8">
        <h2 className="mb-5 text-2xl font-semibold">Start with an example</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {tickets.map((ticket) => (
            <a
              key={ticket.id}
              className="group ticket card p-4 transition-[border-color,box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:border-accent"
              href={"/plan?example=" + ticket.id}
            >
              <CornerDownLeft
                aria-hidden="true"
                size={16}
                strokeWidth={1.5}
                className="transition-transform duration-150 ease-out group-hover:-translate-x-0.5 group-hover:text-accent"
              />
              <strong className="mt-3 block">{ticket.title}</strong>
              <span className="text-sm text-ink-muted">{ticket.summary}</span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
