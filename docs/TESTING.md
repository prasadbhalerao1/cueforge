# Testing strategy and verification

All gates run via `npm run verify` (`lint`, `format:check`, `headers`, `typecheck`, `knip`, `coverage`, `build`, `size`).

## Automated test suite (133 tests across 17 files)

| Layer | Files | What is covered |
|---|---|---|
| Domain rules & math | [`src/domain/checks.test.ts`](../src/domain/checks.test.ts), [`money-time.test.ts`](../src/domain/money-time.test.ts), [`shopping.test.ts`](../src/domain/shopping.test.ts), [`exports-what-if.test.ts`](../src/domain/exports-what-if.test.ts), [`contrast.test.ts`](../src/domain/contrast.test.ts), [`parse-brief.test.ts`](../src/domain/parse-brief.test.ts) | Every rule passing and failing (`budget.*`, `schedule.*`, `checklist.*`), exact largest-remainder budget scaling, schedule repacking, backward-dated checklists (past dates, today, leap years), quantities, code-priced shopping list sizing & rescaling, CSV formula-injection protection (`budgetCsv`, `shoppingCsv`), `.ics` escaping, what-if diffs, deterministic rough-brief extraction & merge clamping, WCAG AA contrast ratio calculation |
| Design & motion gates | [`src/styles/tokens.test.ts`](../src/styles/tokens.test.ts), [`src/styles/motion.test.ts`](../src/styles/motion.test.ts) | Every foreground/background CSS variable pair in light and dark themes checked against WCAG AA; every motion token verified `≤ 300 ms` |
| Architecture boundaries | [`server/architecture.test.ts`](../server/architecture.test.ts) | Fails if `src/domain` uses I/O, React, `Date`, or `Math.random`; fails if UI imports `server/`; fails if any UI file outside `src/lib/api-client.ts` calls `fetch` |
| Server & middleware | [`server/app.test.ts`](../server/app.test.ts), [`server/adapters/adapters.test.ts`](../server/adapters/adapters.test.ts), [`server/lib/lib.test.ts`](../server/lib/lib.test.ts), [`server/middleware/error-handler.test.ts`](../server/middleware/error-handler.test.ts) | 400 validation errors, extra-field rejection, past-date rejection, origin/JSON/body-limit/rate-limit middleware, Gemini error classification, Langfuse OTLP span encoding without raw text |
| Agent graph & fallbacks | [`server/agents/plan.test.ts`](../server/agents/plan.test.ts) | Seeded send-back → Workhorse budget patch → pass, 2-revision ceiling, parallel shopping ideas & per-agent output previews, invalid JSON / timeout / upstream error → per-section template fallback, key-pool 429 cooldown rotation, prompt-injection fence, ungrounded AI concerns dropped |
| UI journeys & axe | [`src/App.test.tsx`](../src/App.test.tsx), [`src/features/planner/planner.test.tsx`](../src/features/planner/planner.test.tsx), [`src/lib/api-client.test.ts`](../src/lib/api-client.test.ts) | Landing render + CTA href + 3 example tickets + dark/light `vitest-axe`; `/plan` → `/plan/run` full MSW-streamed journey (example → instant facts → agent theatre with previews → 6 tabs incl. shopping → what-if → `.ics`/budget CSV/shopping CSV/print exports → delete), legacy saved plan without shopping list, empty `/plan/run` state, edit/reopen flow, feasibility gate trade-offs, field validation + focus management, 429 retry with inputs kept, corrupted `localStorage` ignored, 404 route, `axe` clean |

## Production checks (2026-12-09)

- **Coverage:** 93.39% statements, 87.51% branches, 93.95% functions, 94.07% lines; `src/domain` at **100%** statements and lines.
- **Live browser verification (Headless Chrome CDP):** workshop plan run on `https://cueforge-app.vercel.app/plan?example=workshop` completed in `19.0 s` (6 AI calls, 7 checks passed) and `15.8 s` (5 AI calls, 7 checks passed, 5 AI concerns) with `0` console errors and `0` page errors; keyboard `ArrowRight` stepped across all tabs in the prior 5-tab build; `scrollWidth === innerWidth` verified at `320 px` and `390 px`.
