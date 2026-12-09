# Architecture

## Design principle
**AI reads and explains. Code decides. The user confirms.** Every decision is a pure, tested function in `src/domain`.

## System diagram
```mermaid
flowchart LR
  UI[React SPA<br/>src/features] --> Client[src/lib/api-client.ts<br/>zod-validated replies]
  UI --> Domain[src/domain<br/>pure decisions]
  Client -->|same origin /api| MW[server middleware<br/>origin · JSON · body limit · rate limit]
  MW --> Routes[routes] --> Services[services] --> Domain
  Services --> Adapters[adapters<br/>timeout · retry · fallback] --> Ext[(External APIs / Gemini)]
```

## Public page and workspace

The build renders the landing HTML from the same React components used in development. The schedule preview uses the workshop template. Public links work before JavaScript loads. A small browser entry handles theme, connectivity and the review animation. Opening `/plan` (event setup) loads React and the planner. Starting a run moves to `/plan/run`, where the agents work and the plan opens; both URLs have prerendered HTML and Back returns to the form. Saved inputs and plans are read only in the browser.

## Request flow
1. The organiser fills the form, picks an example ticket, or pastes a rough brief that `POST /api/parse-brief` turns
   into fields (one AI call, or the deterministic `parseBriefFallback` in `src/domain/parse-brief.ts`).
   `EventInputSchema` (shared zod) validates the result in the browser.
2. The browser shows code-computed facts at once: `checkFeasibility` (gate + trade-offs) and `quantities`.
3. `POST /api/plan` passes origin, JSON-only, 16 KB body limit and a per-IP plan rate limit, then the same schema and a
   "date not in the past" check (today in Asia/Kolkata).
4. `PlanService` returns a cached plan for identical input, otherwise runs the LangGraph `StateGraph`:
   `mastermind` → `workhorse` (schedule, budget, checklist and shopping ideas in parallel; each falls back alone) →
   `devilsAdvocate` (all `runChecks` rules, then `repairDraft` for budget, times and mandatory tasks) →
   back to `revise` (a Workhorse budget patch) when a blocking issue needs judgement, at most 2 times →
   `finalize` (`rebalanceFood` if still short, one AI risk review grounded to plan item ids, `finalizePlan`).
5. Every node emits typed events (`step`, `sent-back`, `fixed`, `plan`) streamed as NDJSON; the UI validates each
   line with `StreamEventSchema` and fills the agent lanes.
6. The plan is saved to localStorage (versioned, validated on load). What-if sliders call `whatIf` in the browser:
   zero AI calls.
7. After the plan, one OTLP batch goes to Langfuse: prompt id/version, model, latency, tokens, verdict; input as a hash.

```mermaid
flowchart LR
  S((start)) --> M[mastermind] --> W[workhorse x4 parallel] --> D[devilsAdvocate: code checks + repair]
  D -- blocking issue needs judgement, revisions < 2 --> R[revise: budget patch] --> D
  D -- otherwise --> F[finalize: last repair + AI review] --> E((plan))
```

## Boundaries enforced by tests
`server/architecture.test.ts` fails CI if `src/domain` uses I/O, React, the clock or randomness; if the UI imports
`server/`; or if any UI file other than `src/lib/api-client.ts` makes network requests.
