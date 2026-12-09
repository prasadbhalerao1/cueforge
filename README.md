# Cueforge

Plan a campus event around a fixed budget, a headcount and a volunteer team. Three agents turn the event brief into a timed run sheet, a budget in rupees and a checklist with owners and dates.
**Live:** https://cueforge-app.vercel.app · **Repo:** https://github.com/prasadbhalerao1/cueforge

## Chosen vertical
**Campus.** Student organisers run fests, workshops and parties on fixed budgets with volunteer teams; that is the
brief's own setting ("college fest, workshop or birthday party").

## Problem identified
Planning by hand in chats and spreadsheets means overspending, clashing timings and forgotten items (water, permission
letters, first aid) show up too late. A single chatbot drafts fast but its totals do not add up, its times overlap, and
it cannot catch its own mistakes (Huang et al., 2023, *LLMs cannot self-correct reasoning yet*).

## Target audience
Riya, a second-year student leading a one-day tech fest: 300 guests, ₹50,000, 5 volunteers, 3 weeks to go. The same
flow serves a 40-person workshop or a 15-guest birthday.

## Proposed solution
Enter event type, date, budget and guests (plus optional timing, venue, team size and notes). **Mastermind** breaks
the work into steps and assigns them, **Workhorse** drafts the schedule, budget split and checklist, and
**Devil's Advocate** checks the draft with code, fixes what code can, and sends the rest back to Workhorse. The result
is a plan whose numbers passed named checks, with AI opinions labelled separately.

**A review you can reproduce.** In the graph test, a draft allocates ₹1,000 to food for 300 guests. The fest rule requires ₹40 per guest. Devil’s Advocate returns the food line to Workhorse, which reallocates ₹20,000 to food and ₹25,000 to décor, preserving the ₹5,000 reserve and ₹50,000 total. The next check clears the blocking finding. A separate test exercises the two-revision limit. [Revision tests](server/agents/plan.test.ts)

[Open the planner](https://cueforge-app.vercel.app/plan) or [start with the workshop example](https://cueforge-app.vercel.app/plan?example=workshop).

## Approach and logic
```mermaid
flowchart LR
  S((start)) --> M[Mastermind: steps + assumptions] --> W[Workhorse: schedule, budget, checklist in parallel]
  W --> D[Devil's Advocate: code checks + code repair]
  D -- blocking issue needs judgement, revisions < 2 --> R[Workhorse: budget patch] --> D
  D -- otherwise --> F[Finalize: last repair + one AI risk review] --> P((plan))
```
LangGraph `StateGraph` (`server/agents/graph.ts`), streamed to the browser as NDJSON so each step and every "sent back"
reason is visible.

**What code decides vs what the AI does**
| Code (`src/domain`, 100% covered) | AI (Gemini, validated and grounded) |
|---|---|
| Totals, contingency, food per guest, overlaps, event window, mandatory items, due dates, owners, quantities, feasibility, what-if | Step focus notes and assumptions, segment titles, proposed budget lines, task wording, lead-time choice from an enum, soft risks tied to plan item ids |

**Rules (each shown to the user with its numbers)**
| Rule id | Check | Threshold and why |
|---|---|---|
| `budget.within-cap` | lines sum ≤ budget | hard cap; code rescales exactly (largest-remainder) |
| `budget.contingency` | reserve ≥ 5% | below 5% one late vendor change overspends; repaired to 10% |
| `budget.food-per-guest` | food ÷ guests ≥ 50% of the type's floor (fest ₹80, workshop ₹120, birthday ₹250) | needs judgement: sent back to Workhorse; code rebalances from optional lines if still short |
| `schedule.no-overlap`, `schedule.in-window` | no clashes; inside start + duration | repacked back to back by code |
| `checklist.mandatory` | water, first aid; permission for fests or > 100 guests; security > 100; rain plan if outdoor in Jun–Sep; cake for birthdays | missing items added by code |
| `checklist.on-time` | due date (event date − lead days) not before today | flagged "late: start today" |
| feasibility gate | budget ÷ guests ≥ floor | trade-offs offered before any AI call ("invite up to 62 guests") |

Quantities: water 0.2 L (indoor) / 0.4 L (outdoor) per guest-hour, food +10% buffer and a second serving from 5 h,
seating share by type, 1 bin per 50, 1 volunteer per 25–40, 1 first-aid kit per 100. These are planning assumptions,
labelled as such in the app.

## Technology stack
| Layer | Choice | Why |
|---|---|---|
| UI | React 19, Vite, Tailwind v4, Radix Tabs, lucide | small initial bundle, accessible primitives |
| Contracts | zod v4 in `src/schemas`, shared by UI and API | one validation for form, API, stream and storage |
| API | Hono as one Vercel function | same origin, security middleware in one place |
| Agents | LangGraph JS + `@google/genai` (gemini-3.5-flash-lite) | explicit review loop; fast, cheap model in JSON mode |
| Observability | Langfuse via OTLP/HTTP | per-call model, latency, tokens, verdict; no user text |
| Tests | Vitest, Testing Library, MSW, vitest-axe | domain, agents with a fake model, UI journeys, a11y |

## How it works
1. Pick an example ticket or fill the form; field errors appear next to each field.
2. Instantly (no AI): feasibility verdict, rupees per guest and the quantity sheet with formulas.
3. Watch the three agent lanes; "Sent back to Workhorse" and "Fixed by code" entries show what changed.
4. Read the plan: Schedule (timeline), Budget (bar + table), Checklist (D-n countdown with owners), Checks
   ("Checked by code" vs "AI opinion, not verified"), Quantities.
5. Move the what-if sliders (code only, 0 AI calls), add deadlines to your calendar (.ics), export the budget (CSV),
   print, or delete the saved plan. A refresh keeps the plan.

## Sample input and output (production, 2026-12-09)
Input: other event, 120 guests, ₹25,000, 16:00 for 5 h, outdoor, 4 organisers, "Alumni meetup on the lawn".
Stream: Mastermind assigned 4 steps → Workhorse drafted all three sections → Devil's Advocate:
`Rebalanced budget ₹25,000 (reserve ₹1,000) → ₹25,000 (reserve ₹2,500)` and
`Moved clashing blocks back to back inside the event hours` → 9 checks passed, 2 fixed by code. 5 AI calls, 4.5 s.
Two tasks were flagged late because the event was 12 days away.

## Testing evidence
See `docs/EVALUATION_EVIDENCE.md` for commands and dates. `npm run verify` (lint with 0 warnings, prettier, file
headers, typecheck, knip, tests with coverage, build, size) passes: 112 tests; coverage 92.50% statements, 87.52%
branches, 92.78% functions, 93.15% lines; `src/domain` 100% lines; public landing JS 1.73 kB and the planner workspace 111.11 kB gzipped (budget 120 kB each).
| Area | What is tested |
|---|---|
| Domain | every rule passing and failing, repairs then re-check, exact budget splits, dates incl. leap years, quantities, exports (CSV formula injection, iCalendar escaping), what-if |
| Agents | send-back → patch → pass, revision cap, invalid JSON / timeout / upstream → labelled template, quota → next key, injected notes stay inside the fence, ungrounded AI concerns dropped |
| API | 400 on invalid fields, extra keys and past dates; origin, JSON-only, body limit and rate limit (foundation) |
| UI | example → instant facts → stream → plan → tabs → what-if → exports → delete; feasibility gate; field errors; 429 with retry; corrupted storage; 404; axe on each |

## Deployment
```bash
npm ci
cp .env.example .env.local   # GEMINI_API_KEYS, optional LANGFUSE_* keys
npx vercel dev               # SPA + API on one origin
npm run verify
```
Production: one Vercel project, git push deploys. Set `GEMINI_API_KEYS`, `GEMINI_MODELS`, `APP_URL`, `LANGFUSE_*`
and `NODEJS_HELPERS=0` (D-011) in project env.

## Responsible AI and security
Keys only in server env; the user's notes are capped, stripped of `<` `>` and fenced as untrusted input; every reply is
zod-validated and grounded (unknown ids dropped); numbers never come from the model; any AI failure falls back per
section to a labelled template; strict CSP and security headers; per-IP rate limits; data stays in the browser with a
delete control; traces hold hashes and counts only.

## Assumptions and limitations
- Ratios and per-guest floors are planning estimates, not vendor prices.
- AI concerns are opinions and are not verified; the app says so.
- Single-day events, English only, no accounts or vendor booking.
- On the free Gemini tier a section can fall back to the template when quota is hit; it is labelled in the UI.

## Structure
`src/domain` decisions · `src/schemas` contracts · `src/features` UI capabilities · `server/agents` graph, nodes and
prompts · `server/ai` key pool and prompt runner · `server/adapters` Gemini and Langfuse · `docs/` SRS, plan,
architecture, decisions, prompts, evidence.

**Live application:** https://cueforge-app.vercel.app

## Screenshots

Production workshop plan, captured on 9 December 2026.

[Landing](docs/screenshots/landing.png) · [Agent theatre](docs/screenshots/theatre.png) · [Schedule](docs/screenshots/schedule.png) · [Budget](docs/screenshots/budget.png) · [Checklist](docs/screenshots/checklist.png) · [Checks](docs/screenshots/checks.png) · [Quantities](docs/screenshots/quantities.png) · [Mobile, 390 px](docs/screenshots/mobile-390.png)

PageSpeed Insights could not resolve the production URL on 9 December 2026. The public API also returned its daily quota limit for mobile and desktop.
