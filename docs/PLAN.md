# PLAN: TrioPlan (Agent Trio AI Event Planner)

**One line:** three agents draft your event plan; every Devil's Advocate finding is either proven by code with the
numbers or labelled as AI opinion, and the plan comes back dated, sized to your guests and ready to hand out.

**User:** a student organiser of a 300-guest college fest with ₹50,000, 5 volunteers, 3 weeks before the date.

## Requirements → feature → file → test
| R | Feature | Main files | Test |
|---|---|---|---|
| R1 | Event form + validation | `src/schemas/event.ts`, `src/features/plan-form/` | schema `it.each`, form axe + invalid input |
| R2 | Mastermind steps + assumptions | `server/agents/mastermind.ts`, `server/prompts/mastermind.v1.ts` | fake transport: valid, bad ids, fallback |
| R3 | Workhorse, 3 sections in parallel | `server/agents/workhorse.ts`, `server/prompts/workhorse-*.v1.ts` | fake transport per section |
| R4 | Schedule normalise + overlap check | `src/domain/schedule.ts` | overlaps, outside window, repack |
| R5 | Budget totals, per-guest, contingency, scaling | `src/domain/budget.ts` | sums exact (paise rounding), scale-to-cap |
| R6/U2 | Backward-dated checklist, owners, late flags, .ics | `src/domain/checklist.ts`, `src/domain/ics.ts` | lead times, past/today, owners balanced |
| R7/U1 | Code checks (named rules) + AI concern lane | `src/domain/checks.ts`, `server/agents/devils-advocate.ts` | `it.each` per rule id |
| R8 | Graph loop, repair, max 2 revisions, 8-call cap | `server/agents/graph.ts`, `src/domain/repair.ts` | seeded failing draft → ticket → fix → pass |
| R9 | Plan tabs, export CSV/ics/print, localStorage | `src/features/plan-view/`, `src/lib/storage.ts` | corrupted storage, delete, export sums |
| R10 | Template planner fallback, labelled | `src/domain/templates.ts` | no key / bad JSON → labelled plan passes checks |
| U3 | Per-guest quantity sheet with formulas | `src/domain/quantities.ts` | by guests, hours, outdoor |
| U4 | Feasibility gate + trade-offs | `src/domain/feasibility.ts` | ₹5,000 / 500 guests |
| U5 | What-if (stretch): code-only recompute + diff | `src/domain/diff.ts` | changed fields listed |

## Context-aware (input → output)
Event type → steps, template, weights, mandatory items · guests → quantities, per-guest ₹, crowd checks ·
budget → feasibility, category ₹, contingency · date → due dates, late tasks, weekday note, monsoon rain plan ·
outdoor → rain/shade, water ratio · team size → task owners.

## Server shape
`POST /api/plan` → NDJSON stream of node events (`step`, `section`, `check`, `sentBack`, `repair`, `final`).
`server/ai/` (key pool, Gemini transport, prompt runner with zod + grounding, cache, call budget),
`server/agents/` (LangGraph nodes + graph), `server/observability/langfuse.ts` (optional, hashes only).
Domain stays pure and is shared by template fallback and what-if in the browser.

## Phases (commit + push after each)
P1 deploy skeleton + LangGraph cold-start check → P2 domain (checks, budget, schedule, checklist, quantities,
feasibility, templates) + form + plan view on the template path → P3 Gemini agents + graph + streaming + Langfuse →
P4 states, storage, export, what-if → P5 hardening (a11y, 320 px, failure tests) → P6 docs, evidence, screenshots →
P7 gate.

## Needs from you
GitHub repo (I can create a public one with `gh`), `npx vercel login`, GEMINI_API_KEYS, Langfuse keys (optional).
