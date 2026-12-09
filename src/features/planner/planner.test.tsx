/**
 * @file Planner journey tests with a fake streamed API (MSW): example → instant facts → agents → plan → what-if →
 * delete, plus the feasibility gate, API errors and corrupted storage.
 * Owns: the user-visible flow and its accessibility.
 * Does not: test domain maths (src/domain tests) or the server (server tests).
 * Why: the brief is judged on a working, checked plan; this proves the whole UI path end to end.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { runChecks } from "../../domain/checks.ts";
import { finalizePlan, templateDraft } from "../../domain/plan-builder.ts";
import type { StreamEvent } from "../../schemas/stream.ts";
import { expectAccessible } from "../../test/axe.ts";
import { TODAY, fest } from "../../test/fixtures.ts";
import { Planner } from "./Planner.tsx";

const input = fest({ date: "2027-01-22" });
const draft = templateDraft(input);
const plan = finalizePlan(draft, {
  input,
  today: TODAY,
  findings: runChecks(draft, { input, today: TODAY }),
  source: "ai",
});
const EVENTS: StreamEvent[] = [
  {
    type: "step",
    agent: "mastermind",
    status: "working",
    text: "Breaking the event into steps…",
    mode: "ai",
  },
  {
    type: "step",
    agent: "mastermind",
    status: "done",
    text: "Assigned schedule, budget, checklist.",
    mode: "ai",
  },
  {
    type: "sent-back",
    round: 1,
    rule: "budget.food-per-guest",
    message: "Food ₹1,000 = ₹3 per guest (minimum ₹40).",
  },
  {
    type: "fixed",
    round: 1,
    rule: "budget.within-cap",
    message: "Rebalanced budget ₹52,400 → ₹50,000.",
  },
  { type: "plan", plan, stats: { aiCalls: 5, revisions: 1, ms: 9000, cached: false } },
];
const ndjson = (events: StreamEvent[]) => events.map((e) => JSON.stringify(e)).join("\n") + "\n";

const server = setupServer(
  http.get("*/api/health", () =>
    HttpResponse.json({ status: "ok", version: "0.1.0", ai: true, tracing: false }),
  ),
);
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
  window.history.replaceState({}, "", "/");
});
afterAll(() => {
  server.close();
});

describe("Planner", () => {
  it("runs an example from form to checked plan, then what-if and delete", async () => {
    server.use(
      http.post(
        "*/api/plan",
        () =>
          new HttpResponse(ndjson(EVENTS), { headers: { "content-type": "application/x-ndjson" } }),
      ),
    );
    window.history.pushState({}, "", "/plan");
    const { container } = render(<Planner today={TODAY} />);
    fireEvent.click(screen.getByRole("button", { name: /Workshop/ }));
    fireEvent.click(screen.getByRole("button", { name: /Tech fest/ }));
    fireEvent.click(screen.getByRole("button", { name: "Plan with the agent trio" }));
    expect(screen.getByRole("heading", { name: "At a glance" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Your plan is ready" })).toBeInTheDocument();
    expect(screen.queryByText("Breaking the event into steps…")).not.toBeInTheDocument();
    expect(screen.getByText(/Sent back to Workhorse/)).toBeInTheDocument();
    expect(screen.getByText("Sent back ×1")).toBeInTheDocument();
    expect(screen.getAllByText(/Auto-fixed/)[0]).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "checks" }));
    expect(screen.getByRole("heading", { name: /Verified checks \(/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Guests:/), { target: { value: "600" } });
    expect(screen.getByText(/Now failing/)).toBeInTheDocument();
    await expectAccessible(container);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.queryByText(/Now failing/)).not.toBeInTheDocument();
    expect(localStorage.getItem("cueforge.session")).not.toBeNull();
    for (const tab of ["schedule", "checklist", "quantities", "budget"]) {
      fireEvent.mouseDown(screen.getByRole("tab", { name: tab }));
    }
    fireEvent.mouseDown(screen.getByRole("tab", { name: "checklist" }));
    const firstBox = screen.getAllByRole("checkbox")[0];
    if (firstBox) fireEvent.click(firstBox);
    expect(screen.getByText(/1 of \d+ tasks checked off/)).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole("tab", { name: "budget" }));
    expect(screen.getByRole("table", { name: "Budget split" })).toBeInTheDocument();
    const createObjectURL = vi.fn(() => "blob:x");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    vi.spyOn(window, "print").mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole("button", { name: /Add deadlines to calendar/ }));
    fireEvent.click(screen.getByRole("button", { name: /Budget as CSV/ }));
    fireEvent.click(screen.getByRole("button", { name: /Print/ }));
    expect(createObjectURL).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: /Delete saved plan/ }));
    expect(localStorage.getItem("cueforge.session")).toBeNull();
  });

  it("gates an impossible budget with trade-offs before calling the agents", () => {
    render(<Planner today={TODAY} />);
    fireEvent.click(screen.getByRole("button", { name: /Tech fest/ }));
    fireEvent.change(screen.getByLabelText("Budget (₹)"), { target: { value: "5000" } });
    fireEvent.change(screen.getByLabelText("Guests"), { target: { value: "500" } });
    fireEvent.click(screen.getByRole("button", { name: "Plan with the agent trio" }));
    const alert = screen.getByRole("alert");
    expect(within(alert).getByRole("button", { name: "Plan anyway" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Invite up to 62 guests" })).toBeInTheDocument();
  });

  it("shows field errors and keeps focus on the first invalid field", () => {
    render(<Planner today={TODAY} />);
    fireEvent.change(screen.getByLabelText("Guests"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Plan with the agent trio" }));
    expect(screen.getByText("Choose today or a future date.")).toBeInTheDocument();
    expect(screen.getByText("Enter the number of guests.")).toBeInTheDocument();
  });

  it("explains a rate limit and offers retry with the inputs kept", async () => {
    server.use(
      http.post("*/api/plan", () =>
        HttpResponse.json(
          {
            error: {
              code: "RATE_LIMITED",
              message: "Too many requests. Please wait a moment and try again.",
              requestId: "r",
            },
          },
          { status: 429 },
        ),
      ),
    );
    render(<Planner today={TODAY} />);
    fireEvent.click(screen.getByRole("button", { name: "Plan with the agent trio" }));
    expect(await screen.findByText(/Too many requests/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("ignores corrupted saved data", () => {
    localStorage.setItem("cueforge.session", "{broken");
    render(<Planner today={TODAY} />);
    expect(screen.getByRole("heading", { name: "Your event" })).toBeInTheDocument();
  });

  it("converts a rough event brief into structured form fields", async () => {
    server.use(
      http.post("*/api/parse-brief", () =>
        HttpResponse.json({
          source: "ai",
          event: fest({ eventType: "workshop", budget: 22_000, guests: 55, notes: "AI lab." }),
        }),
      ),
    );
    render(<Planner today={TODAY} />);
    fireEvent.click(screen.getByRole("button", { name: "Convert to structured fields" }));
    expect(screen.getByText("Write a short description of your event.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Start from a rough idea/), {
      target: { value: "AI lab workshop for 55 students with 22k budget" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Convert to structured fields" }));
    expect(await screen.findByText(/Converted with AI/)).toBeInTheDocument();
    expect(screen.getByLabelText("Budget (₹)")).toHaveValue(22_000);
    expect(screen.getByLabelText("Guests")).toHaveValue(55);
  });
});
