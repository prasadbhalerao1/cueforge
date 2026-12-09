# Cueforge

Plan a campus event around a fixed budget, a headcount and a volunteer team. Three AI agents turn an event brief into a timed run sheet, an exact budget in rupees and a backward-dated checklist with owners — with every number, time and rule checked by deterministic code.

> **Live:** https://cueforge-app.vercel.app · **Event setup:** https://cueforge-app.vercel.app/plan · **Run and plan:** https://cueforge-app.vercel.app/plan/run · **Quick-start example:** https://cueforge-app.vercel.app/plan?example=workshop · **Health:** https://cueforge-app.vercel.app/api/health · **For AI agents:** https://cueforge-app.vercel.app/llms.txt · **Repo:** https://github.com/prasadbhalerao1/cueforge

## Problem statement → implementation

The brief ("The Agent Trio: AI Event Planner") asks for a web app where the user enters event type, date, budget and guests, and three agents produce a schedule, budget split and checklist that is practical, checked and ready to use. Every clause maps to shipped code and a test:

| Brief requirement | How Cueforge meets it | Code | Proven by |
|---|---|---|---|
| User enters **event type, date, budget, guests** | One shared Zod schema validates the form in the browser and the API on the server (plus start time, hours, venue, team, notes); a rough free-text brief can be converted into these fields | [`src/schemas/event.ts`](src/schemas/event.ts), [`src/features/plan-form/`](src/features/plan-form/) | field-error and 400 tests in `planner.test.tsx`, `app.test.ts` |
| **Mastermind** breaks the task into steps and assigns them | First LangGraph node: returns ordered steps (schedule, budget, checklist, risk review), each assigned to an agent with a focus note, plus stated assumptions | [`server/agents/nodes.ts`](server/agents/nodes.ts), [`prompts/mastermind.ts`](server/agents/prompts/mastermind.ts) | `server/agents/plan.test.ts` |
| **Workhorse** completes each step | Drafts the run-of-show schedule, budget, checklist and shopping list in 4 parallel calls; each section independently falls back to a labelled template, and the UI shows what each call produced | [`server/agents/nodes.ts`](server/agents/nodes.ts), [`prompts/workhorse.ts`](server/agents/prompts/workhorse.ts), [`prompts/shopping.ts`](server/agents/prompts/shopping.ts) | fake-transport tests per section |
| **Devil's Advocate** checks mistakes and risks | Runs every named code rule (budget cap, contingency, food per guest, clashes, event window, mandatory tasks, late tasks), then one grounded AI risk review | [`server/agents/devils-advocate.ts`](server/agents/devils-advocate.ts), [`src/domain/checks.ts`](src/domain/checks.ts) | `checks.test.ts` (each rule pass + fail) |
| …and **sends work back to be fixed** | Exact issues are repaired in code (`before → after`); judgement calls are sent back to Workhorse as a budget patch and re-checked, at most 2 rounds | [`server/agents/graph.ts`](server/agents/graph.ts), [`server/agents/revise.ts`](server/agents/revise.ts), [`src/domain/repair.ts`](src/domain/repair.ts) | send-back → patch → pass and 2-round cap tests |
| Output: **schedule, budget split, checklist** | Run-of-show schedule (what happens, what must be ready, a lead per block), rupee-exact budget table + bar, a shopping list priced exactly from the budget, backward-dated checklist with owners, plus per-guest quantities | [`src/features/plan-view/`](src/features/plan-view/), [`src/domain/`](src/domain/) | full UI journey in `planner.test.tsx` |
| **Practical** | Feasibility gate with trade-offs before any AI call, per-guest food floors, mandatory safety tasks, what-if sliders | [`src/domain/feasibility.ts`](src/domain/feasibility.ts), [`src/domain/what-if.ts`](src/domain/what-if.ts) | domain tests (100% coverage) |
| **Checked** | No number or pass/fail comes from the LLM; every verified finding shows its rule ID and numbers; AI concerns are labelled "Suggestion, not verified" | [`src/domain/checks.ts`](src/domain/checks.ts), [`server/agents/finalize.ts`](server/agents/finalize.ts) | grounding tests (ungrounded concerns dropped) |
| **Ready to use** | `.ics` calendar deadlines, formula-safe budget and shopping CSVs, print view, plan saved in the browser | [`src/domain/exports.ts`](src/domain/exports.ts), [`src/features/plan-view/ExportBar.tsx`](src/features/plan-view/ExportBar.tsx) | `exports-what-if.test.ts` |
| **Build and deploy** a web app | Live on Vercel; SPA + API on one origin; every push to `main` deploys | [`vercel.json`](vercel.json), [`api/index.ts`](api/index.ts) | live health: `/api/health` |

## The flow in 30 seconds

```
/plan: pick a demo (starts the agents at once), describe a rough idea (AI extracts the fields) or fill the form
  → Instant numbers (0 AI calls): feasibility floor + trade-offs + per-guest quantities with formulas
  → Mastermind breaks the event into ordered steps and states its assumptions
  → /plan/run: Workhorse drafts schedule, budget, checklist and shopping list in 4 parallel calls (each with a template fallback); every lane shows what the agent produced
  → Devil's Advocate checks every rule in code, auto-repairs exact fixes, and sends judgement calls back (max 2 rounds)
  → Plan document: schedule timeline, budget bar + table summing to 100%, interactive D-n checklist, Verified checks vs AI opinions, What-if sliders (0 AI calls), .ics / CSV / print export, browser-local storage with Start fresh / Delete
```

## Measured results

| Metric | Result |
|---|---|
| Lighthouse 13.7.0 (`/` landing, mobile) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO · **100** Agentic Browsing (FCP 1.2 s, LCP 1.2 s, CLS 0) |
| Lighthouse 13.7.0 (`/` landing, desktop) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (FCP 0.2 s, LCP 0.2 s, CLS 0) |
| Lighthouse 13.7.0 (`/plan` workspace, mobile) | **97** Performance · **100** Accessibility · **96** Best Practices · **100** SEO (FCP 0.8 s, LCP 0.8 s, CLS 0) |
| Lighthouse 13.7.0 (`/plan` workspace, desktop) | **100** Performance · **100** Accessibility · **96** Best Practices · **100** SEO (FCP 0.2 s, LCP 0.2 s, CLS 0) |
| Automated tests & coverage | **133 / 133** passing across 17 files · **93.39%** statements, **94.07%** lines, `src/domain` **100%** statements and lines |
| Static & architecture gates | ESLint **0** warnings, Prettier clean, file headers checked, strict TypeScript **0** errors, knip clean, one-way dependency boundaries |
| Initial JS budget (gzip) | **1.82 kB** landing (`/`), **115.01 kB** workspace before a run (`/plan`) — limit 120 kB each |
| Accessibility (`vitest-axe` + live) | **0** axe violations on `/` and `/plan` in both light and dark themes; keyboard ArrowRight tested across the plan tabs; **0** horizontal overflow at 320 px and 390 px |
| Live AI runs | Current build (real Gemini, production build served locally): Workshop demo **4.0 s / 6 AI calls**, Birthday demo **5.0 s / 6 AI calls**, **0** console errors or warnings, Langfuse trace received. Earlier production build: non-demo input 4.5 s server time (5 AI calls, 9 checks passed, 2 auto-fixed) |
| Security & dependencies | `npm audit --audit-level=low`: **0** vulnerabilities; strict CSP, origin check, JSON-only 16 KB body limit, per-IP rate limits, untrusted-input fence, zod + ID grounding on every LLM output |
| AI observability | Langfuse OTLP/HTTP spans live in production (prompt version, model, tokens, latency, verdict; hashes only, zero user text) |

All values measured on `2026-12-09` locally or against `https://cueforge-app.vercel.app`. Lighthouse scores were measured with Lighthouse 13.7.0 against the live URL. Full commands, environments and history are in [docs/EVALUATION_EVIDENCE.md](docs/EVALUATION_EVIDENCE.md).

## Engineering highlights

1. **AI drafts and explains; code decides.** Every rupee total, contingency check, time overlap, due date, volunteer owner and quantity comes from pure functions in [`src/domain/`](src/domain/) (100% line coverage). No number or pass/fail status ever comes from an LLM.
2. **Proven checks vs unverified opinions.** Devil's Advocate separates findings into **Verified checks** (rule ID + exact numbers, e.g. `budget.food-per-guest`) and **AI concerns** labelled `"Suggestion, not verified"` and grounded to existing plan item IDs ([`server/agents/finalize.ts`](server/agents/finalize.ts)).
3. **Send-back revision loop with hard cost caps.** LangGraph `StateGraph` ([`server/agents/graph.ts`](server/agents/graph.ts)) repairs deterministic issues first (`repairDraft`), sends judgement calls back to Workhorse as a targeted budget patch (max 2 rounds), and enforces an 8-call and 25 s budget with per-section template fallbacks.
4. **Static-first crawlable landing + lazy workspace.** Build-time prerendering ([`scripts/prerender.mjs`](scripts/prerender.mjs)) serves `/`, `/plan` and `/plan/run` shells with inline CSS and semantic HTML before JavaScript runs, plus [`robots.txt`](public/robots.txt), [`sitemap.xml`](public/sitemap.xml), [`llms.txt`](public/llms.txt) and [`.well-known/ard.json`](public/.well-known/ard.json).
5. **Instant browser-only what-if & exports.** Guest and budget sliders recompute quantities, budget splits and flipped checks in the browser with zero AI calls ([`src/domain/what-if.ts`](src/domain/what-if.ts)). Exports include `.ics` calendar deadlines, formula-injection-safe CSV (`src/domain/exports.ts`), and print.

## Chosen vertical and target user

- **Vertical:** **Campus events.** Student organisers run fests, workshops and parties on fixed budgets with volunteer teams; that is the brief's own setting ("college fest, workshop or birthday party").
- **Problem:** Planning in group chats and spreadsheets lets overspending, clashing timings and forgotten essentials (water, permission letters, first aid) surface too late. Single-prompt chatbots draft quickly but invent totals, overlap slots and miss self-critique.
- **Target user:** Riya, a second-year student leading a one-day tech fest (300 guests, ₹50,000, 5 volunteers, 3 weeks out), as well as a 40-person workshop (₹15,000) or 15-guest outdoor birthday (₹8,000).

## Approach and logic

```mermaid
flowchart LR
  S((start)) --> M[Mastermind: steps + assumptions] --> W[Workhorse: schedule, budget, checklist, shopping in parallel]
  W --> D[Devil's Advocate: code checks + code repair]
  D -- blocking issue needs judgement, revisions < 2 --> R[Workhorse: budget patch] --> D
  D -- otherwise --> F[Finalize: last repair + one AI risk review] --> P((plan))
```

Streamed over `POST /api/plan` as NDJSON (`step`, `sent-back`, `fixed`, `plan`) so the browser renders each agent lane, send-back stamp and `before → after` diff live ([`src/features/agent-theatre/`](src/features/agent-theatre/)).

**What code decides vs what the AI does**

| Code (`src/domain`, 100% line coverage) | AI (Gemini, zod-validated and grounded) |
|---|---|
| Feasibility gate & trade-offs, per-guest quantities, rupee totals, contingency %, food-per-guest floor, time overlaps, event window, mandatory tasks, backward-dated due dates, round-robin owners, what-if diffs, `.ics` & CSV exports | Step selection & focus notes, assumptions, segment titles, proposed budget lines, task wording & lead-time enum choice, budget patch proposals, soft practical risks tied to plan item IDs |

**Code rules (each shown with its rule ID and numbers)**

| Rule ID | Check | Threshold and rationale |
|---|---|---|
| `budget.within-cap` | Lines sum ≤ budget | Hard cap; largest-remainder exact rescale in [`src/domain/budget.ts`](src/domain/budget.ts) |
| `budget.contingency` | Reserve ≥ 5% | Prevents minor vendor changes from breaking the budget; repaired to 10% |
| `budget.food-per-guest` | Food ÷ guests ≥ 50% of event floor (fest ₹80, workshop ₹120, birthday ₹250) | Judgement call sent back to Workhorse; code rebalances optional lines if still short |
| `schedule.no-overlap`, `schedule.in-window` | No clashes; inside start + duration | Repacked back-to-back within event hours by [`src/domain/repair.ts`](src/domain/repair.ts) |
| `checklist.mandatory` | Water, first aid; permission (fest or > 100 guests); security (> 100); monsoon rain plan (outdoor Jun–Sep); cake (birthday) | Missing items added automatically |
| `checklist.on-time` | Due date (`eventDate − leadDays`) ≥ today | Flagged `"Late: start today"` |
| Feasibility gate | Budget ÷ guests ≥ type floor | Trade-offs offered before any AI call (`"Invite up to 62 guests"`) |

## API

| Endpoint | Purpose | Protection |
|---|---|---|
| `POST /api/plan` | Runs the three-agent graph and streams NDJSON events (`step`, `sent-back`, `fixed`, `plan`, `error`) | Origin check, JSON-only, 16 KB body limit, per-IP plan rate limit, shared Zod schema, date not in the past |
| `POST /api/parse-brief` | Turns a rough free-text brief into validated form fields (`source: "ai"` or `"fallback"`) | Same middleware and rate limit, `Cache-Control: no-store`, deterministic parser when AI is unavailable |
| `GET /api/health` | Status, AI and tracing availability (booleans only, no secrets) | Read-only |

Errors use one shape (`{ error: { code, message } }`) mapped from a single `AppError` type; stack traces are never returned.

## Technology stack

| Layer | Choice | Why |
|---|---|---|
| UI | React 19, Vite 8, Tailwind v4, Radix Tabs, Lucide, Inter Variable | 1.82 kB landing / 115.01 kB workspace gzip, accessible primitives, light + dark contrast-tested tokens |
| Contracts | Zod v4 (`src/schemas/`) shared by UI and API | Single source of truth for form, API, NDJSON stream and `localStorage` |
| API | Hono (`server/app.ts`) as one Vercel serverless function (`api/index.ts`) | Same origin (no CORS), centralised security middleware |
| Agents | LangGraph JS `StateGraph` + `@google/genai` (`gemini-3.5-flash-lite`) | Explicit review loop with hard call/time caps and per-section fallbacks |
| Observability | Langfuse via OTLP/HTTP `fetch` | Zero SDK overhead; records latency, tokens, model and verdict without user text |
| Tests | Vitest, Testing Library, MSW, `vitest-axe`, Lighthouse 13.7.0 | Domain unit tests, fake-transport agent graph tests, full UI journey + a11y checks |

## Testing & quality gates

Run `npm run verify` to execute every check in sequence: ESLint (`--max-warnings 0`), Prettier check, 4-part file header check (`scripts/check-headers.mjs`), strict TypeScript (`tsc --noEmit`), `knip` dead-code check, Vitest coverage (`133/133` tests), production build + prerender, and `size-limit`.

| Area | What is verified |
|---|---|
| Domain (`src/domain/*.test.ts`) | Every rule passing and failing, repairs + re-check, exact paise-free budget splits, dates incl. leap years, quantities, CSV formula-injection escaping, iCalendar escaping, what-if diffs, WCAG AA contrast in both themes, motion ceiling ≤ 300 ms |
| Agents (`server/agents/plan.test.ts`) | Send-back → patch → pass, 2-revision cap, run-of-show detail and code-priced shopping list, per-agent output previews, invalid JSON / timeout / upstream failure → labelled template fallback, quota rotation across keys, untrusted `<input>` fence, ungrounded AI concerns dropped |
| API & architecture (`server/app.test.ts`, `server/architecture.test.ts`) | 400 on invalid fields, extra keys and past dates; origin check, JSON-only, body limit, rate limit; strict one-way imports (`src/domain` pure) |
| UI & accessibility (`src/App.test.tsx`, `src/features/planner/planner.test.tsx`) | Landing CTA + example tickets, demo click → `/plan/run` journey (NDJSON theatre with output previews → plan tabs incl. shopping → what-if → exports → delete), empty run page, Edit event and reopen, feasibility gate, field errors, 429 retry, corrupted storage, 404, `axe` clean in light and dark mode |

## Live sample output (2026-12-09)

- **Non-demo input:** Other event, 120 guests, ₹25,000, 16:00 for 5 h, outdoor, 4 organisers, `"Alumni meetup on the lawn"` → `POST /api/plan` returned HTTP 200 in **4.5 s** server time (5 AI calls): `Rebalanced budget ₹25,000 (reserve ₹1,000) → ₹25,000 (reserve ₹2,500)`, `Moved clashing blocks back to back inside the event hours`, **9 checks passed, 2 auto-fixed**.
- **Workshop demo (browser, current build):** one click → `/plan/run`, plan ready in **4.0 s** with **6 AI calls**: 7 checks passed, 1 late task flagged, 5 grounded AI concerns, a 6-block run of show and a 5-item shopping list summing to ₹13,500 (₹15,000 minus the reserve); zero console errors or warnings.
- **Birthday demo (browser, current build):** **5.0 s**, **6 AI calls**, 8 checks passed, 2 late tasks flagged, 5 AI concerns; the Langfuse trace arrived with 6 generations.

## Screenshots

Screenshots of a real Workshop run (live Gemini calls, no mocks), captured on `2026-12-09` from a production build served locally:

**Landing (`/`)**

![Cueforge landing page with a sample workshop run sheet and an example review round](docs/screenshots/landing.png)

**The three agents at work (`/plan/run`)**

![Mastermind, Workhorse and Devil's Advocate lanes streaming their steps live](docs/screenshots/theatre.png)

| Event setup (`/plan`) | Schedule (run of show) | Budget |
|---|---|---|
| ![Event form with one-click demo events and the rough-brief converter](docs/screenshots/setup.png) | ![Timed run-of-show schedule with a lead, details and setup needs per block](docs/screenshots/schedule.png) | ![Budget split in rupees summing exactly to the cap](docs/screenshots/budget.png) |

| Shopping list | Checklist | Checks |
|---|---|---|
| ![Shopping list with quantities and prices split exactly from the budget](docs/screenshots/shopping.png) | ![Backward-dated checklist with owners and due dates](docs/screenshots/checklist.png) | ![Verified code checks with rule IDs next to labelled AI suggestions](docs/screenshots/checks.png) |

| Quantities | Mobile 390 px | Mobile 320 px |
|---|---|---|
| ![Per-guest quantities with formulas](docs/screenshots/quantities.png) | ![Run page at 390 px width](docs/screenshots/mobile-390.png) | ![Setup page at 320 px width with no horizontal overflow](docs/screenshots/mobile-320.png) |


## Deployment & local setup

```bash
npm ci
cp .env.example .env.local   # GEMINI_API_KEYS, optional LANGFUSE_* keys
npx vercel dev               # SPA + API on one origin
npm run verify               # full lint, format, headers, types, knip, coverage, build, size check
```

Production deploys automatically from `main` to Vercel (`vercel.json` sets `maxDuration = 60` on `api/index.ts` and serves prerendered HTML for `/`, `/plan` and `/plan/run`).

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEYS` | Optional (template fallback runs without keys) | Comma-separated Gemini API keys rotated with 60 s cooldown on 429/auth errors |
| `GEMINI_MODELS` | Optional | Ordered model fallback list (defaults to `gemini-3.5-flash-lite`, `gemini-3.5-flash`) |
| `AI_DAILY_CALL_LIMIT` | Optional | Per-instance daily AI call cap |
| `APP_URL` | Yes in production | Allowed origin for `POST /api/plan` |
| `NODEJS_HELPERS` | Yes (`0` on Vercel) | Keeps raw POST request streams intact for Hono (`D-011`) |
| `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST` | Optional | OTLP tracing (metadata and hashes only; disabled when absent) |

## Responsible AI and security

- Keys stay exclusively in server environment variables; never sent to or stored in the browser.
- Organiser notes are length-capped (800 chars), stripped of `<` `>`, and wrapped in `<untrusted_input type="organiser_notes">` with explicit injection-resistance instructions.
- Every LLM response is `JSON.parse`d, validated against strict Zod schemas, and grounded against valid step/plan IDs; any failure triggers a labelled per-section template fallback.
- Strict CSP (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), HSTS, `X-Content-Type-Options: nosniff`, origin check, JSON-only 16 KB body limit, and per-IP rate limiting.
- Privacy by default: no accounts; browser data stays in `localStorage` with a Delete button, and server logs/traces store request hashes and counts only.

## Architectural decisions & scope

Every boundary in Cueforge is an intentional engineering choice optimised for speed, predictability and zero-PII reliability:

- **Stateless server, browser-local persistence:** keeping event inputs and saved plans strictly in Zod-validated `localStorage` with one-click deletion (`src/lib/storage.ts`) removes login friction and avoids storing personal event data server-side.
- **Deterministic verification over model arithmetic:** LLM replies are treated as untrusted proposals—budget caps, contingency reserves, schedule repacking, shopping quantities, unit prices and backward-dated deadlines are computed and verified in pure, 100%-covered TypeScript (`src/domain/`).
- **Pre-vendor planning scope:** tailored to produce an actionable run-of-show schedule, budget split, priced shopping list and owner-assigned checklist before committing funds to external vendors (`src/domain/profiles.ts`).
- **Independent per-section fallback:** if an upstream call hits quota or times out, only that section falls back to a checked domain template and labels itself `"template"` in the UI rather than failing the plan.

## Structure & documentation

- `src/domain/` pure decisions · `src/schemas/` shared Zod contracts · `src/features/` UI capabilities · `src/styles/` tokens & motion · `server/agents/` LangGraph nodes, graph & prompts · `server/ai/` key pool & prompt runner · `server/adapters/` Gemini & Langfuse
- Docs: [SRS](docs/SRS.md) · [Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Prompts](docs/PROMPTS.md) · [Security](docs/SECURITY.md) · [Testing](docs/TESTING.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Efficiency](docs/EFFICIENCY.md) · [Evaluation evidence](docs/EVALUATION_EVIDENCE.md)
