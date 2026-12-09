# Evaluation evidence

Only measured values, each with the command and date. Superseded values move to the History section.

| Metric | Result | Command | Environment | Date |
|---|---|---|---|---|
| Tests (total / passed / failed) | 133 / 133 / 0 across 17 files | `npm run verify` | local | 2026-12-09 |
| Coverage (statements / branches / functions / lines) | 93.47 / 87.54 / 93.95 / 94.15 % (`src/domain` 100% statements and lines) | `npm run verify` | local | 2026-12-09 |
| Static gates (lint, format, headers, typecheck, knip) | 0 ESLint errors/warnings, Prettier clean, all file headers checked, strict `tsc` 0 errors, knip clean | `npm run verify` | local | 2026-12-09 |
| Initial JS (gzip) | 1.82 kB landing (`/`), 115.01 kB workspace before a run (`/plan`) — limit 120 kB each | `npm run size` | build | 2026-12-09 |
| Lighthouse 13.7.0 (`/` landing, mobile) | **99** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (LCP 0.8 s, CLS 0, TBT 120 ms; earlier run scored **100** Performance + **100** Agentic Browsing) | `npx lighthouse https://cueforge-app.vercel.app/` | production | 2026-12-09 |
| Lighthouse 13.7.0 (`/` landing, desktop) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (FCP 0.2 s, LCP 0.2 s, CLS 0, TBT 0 ms) | `npx lighthouse https://cueforge-app.vercel.app/ --preset=desktop` | production | 2026-12-09 |
| Crawlability discovery files | `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/.well-known/ard.json` all return HTTP 200 | `Invoke-WebRequest` | production | 2026-12-09 |
| Lighthouse 13.7.0 (`/plan` workspace, mobile) | **97** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (LCP 2.0 s, CLS 0, TBT 180 ms) | `npx lighthouse https://cueforge-app.vercel.app/plan` | production | 2026-12-09 |
| Lighthouse 13.7.0 (`/plan` workspace, desktop) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (FCP 0.2 s, LCP 0.5 s, CLS 0, TBT 0 ms) | `npx lighthouse https://cueforge-app.vercel.app/plan --preset=desktop` | production | 2026-12-09 |
| Lighthouse 13.7.0 (`/plan/run` run & plan, mobile) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (FCP 0.8 s, LCP 1.8 s, CLS 0, TBT 40 ms) | `npx lighthouse https://cueforge-app.vercel.app/plan/run` | production | 2026-12-09 |
| Lighthouse 13.7.0 (`/plan/run` run & plan, desktop) | **100** Performance · **100** Accessibility · **100** Best Practices · **100** SEO (FCP 0.2 s, LCP 0.5 s, CLS 0, TBT 0 ms) | `npx lighthouse https://cueforge-app.vercel.app/plan/run --preset=desktop` | production | 2026-12-09 |
| PageSpeed Insights web / API | Web UI returned `Unable to resolve https://cueforge-app.vercel.app/`; public API returned HTTP 429 for mobile and desktop | `pagespeed.web.dev` / PSI v5 API | production | 2026-12-09 |
| axe violations | 0 (landing light/dark, `/plan` light/dark, full planner journey) | `expectAccessible` in tests | local | 2026-12-09 |
| npm audit | 0 vulnerabilities | `npm audit --audit-level=low` | local | 2026-12-09 |
| Live plan (non-demo input) | 200, 5 AI calls, 4.5 s server time, 9 checks passed, 2 fixed by code | `curl -N POST /api/plan` | production | 2026-12-09 |
| Live browser journey (workshop example) | Fresh run 19.0 s (6 AI calls, 7 checks passed, 1 finding needing user); subsequent run 15.8 s (5 AI calls, 7 checks passed, 5 AI concerns); zero app console or page errors | Headless Chrome CDP | production | 2026-12-09 |
| Workspace interaction (keyboard & theme) | ArrowRight moved across all 5 tabs (`schedule`, `budget`, `checklist`, `checks`, `quantities`); light/dark toggle updated `data-theme` on `/` and `/plan` | Headless Chrome CDP | production | 2026-12-09 |
| Responsive width (320 px & 390 px) | `scrollWidth === innerWidth` at 320 px on `/` and `/plan`, and at 390 px on `/plan` (0 horizontal overflow) | Headless Chrome CDP | production | 2026-12-09 |
| Local real-AI plans | 5 calls each, 1.4–2.3 s per call, 6–12 s per plan | Vitest + real key | local | 2026-12-09 |

## History

- **2026-12-09 (prior to `765b174` CLS fix):** `/plan` desktop Lighthouse scored 79 Performance (0.491 CLS before prerendering the two-column workspace shell) and 87 Performance (0.253 CLS before reserving `scrollbar-gutter: stable` and matching form height); resolved in `3132b96` and `765b174` to 100 Performance and 0 CLS.
- **2026-12-09 (prior to `3a05e0b`):** 112 / 112 tests, 92.50 / 87.52 / 92.78 / 93.15 % coverage, 1.73 kB landing / 111.11 kB workspace.
- **2026-12-09 (prior to `7e301ab`):** `/plan` and `/plan/run` scored 96 Best Practices because Vite evaluated shared schemas ahead of `src/zod-config.ts` (`new Function("")` CSP probe), and `/plan/run` had 0.102 mobile CLS (`0.043` desktop) before receiving its own single-column prerender and fallback shell in `44c80e6`; both resolved in `7e301ab` to 100 Best Practices and 0 CLS on every route.
- **2026-12-09 (workshop browser run after route split):** 18.9 s, 6 AI calls, 7 checks passed, 1 finding for the organiser, 5 suggestions; CSV totalled ₹15,000, `.ics` contained events, refresh restored saved plan, dark theme persisted, deletion cleared saved plan.
