# Efficiency and resource discipline

Cueforge keeps both browser bundle weight and Gemini API cost tightly bounded.

## Frontend bundle & rendering performance

- **Static-first landing ([`scripts/prerender.mjs`](../scripts/prerender.mjs), [`src/bootstrap.ts`](../src/bootstrap.ts)):** `/` serves build-time rendered HTML with inlined CSS and preloaded Latin-subset `Inter Variable` (`48.25 kB` woff2), keeping initial JS on `/` at **`1.82 kB` gzipped** (React is not loaded until `/plan` opens).
- **Code splitting & size budget ([`package.json`](../package.json), [`src/App.tsx`](../src/App.tsx)):** `/plan` lazy-loads `Planner` (`9.10 kB` gzip) and `PlanView` (`15.59 kB` gzip); total workspace JS before a run is **`115.01 kB` gzipped** under a hard `120 kB` `size-limit` CI gate.
- **Zero layout shift (`CLS = 0`):** `/`, `/plan` and `/plan/run` prerender matching HTML shells and Suspense fallbacks while reserving `scrollbar-gutter: stable`.
- **Browser-local recomputation ([`src/domain/what-if.ts`](../src/domain/what-if.ts)):** dragging guest or budget what-if sliders recomputes quantities, scaled budget lines and flipped checks locally in `0` AI calls.
- **Measured Lighthouse (`2026-12-09`):** **100** across Performance, Accessibility, Best Practices and SEO on desktop for `/`, `/plan` and `/plan/run` plus `/plan/run` mobile (`0` CLS on every route; mobile Performance **99** on `/` and **97** on `/plan`).

## AI call budget, caching and latency

- **Bounded call budget ([`server/config/limits.ts`](../server/config/limits.ts)):** typical plan runs in **6** `gemini-3.5-flash-lite` calls (`1` Mastermind + `4` parallel Workhorse sections + `1` final Devil's Advocate risk review; a send-back adds `1`), with a hard cap of `8` calls, `8 s` per attempt, and a `25 s` whole-plan deadline.
- **Code-first repairs ([`src/domain/repair.ts`](../src/domain/repair.ts)):** budget rescaling, contingency top-ups, schedule repacking and missing mandatory checklist items are repaired deterministically at `0` AI cost; only judgement calls (`budget.food-per-guest`) trigger a targeted revision patch (`workhorse-budget-patch.v1`, max `300` output tokens, max `2` rounds).
- **24-hour LRU cache & key pool ([`server/services/plan.ts`](../server/services/plan.ts), [`server/ai/pool.ts`](../server/ai/pool.ts)):** identical `(input, today)` hashes return in `0` AI calls; API keys rotate with a `60 s` cooldown on `429`/auth errors, and compact Zod JSON schemas disable unnecessary model thinking (`MINIMAL`).
