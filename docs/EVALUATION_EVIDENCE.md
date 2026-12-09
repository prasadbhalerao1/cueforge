# Evaluation evidence

Only measured values, each with the command and date. Superseded values move to the History section.

| Metric | Result | Command | Environment | Date |
|---|---|---|---|---|
| Tests (total / passed / failed) | 112 / 112 / 0 | `npm run verify` | local | 2026-12-09 |
| Coverage (statements / branches / functions / lines) | 95.05 / 89.13 / 93.9 / 95.79 % (src/domain 100% lines) | `npm run verify` | local | 2026-12-09 |
| Initial JS (gzip) | 102.16 kB (limit 120 kB) | `npm run size` | build | 2026-12-09 |
| PageSpeed mobile / desktop | No scores returned (web interface could not resolve host, public API returned HTTP 429 for both strategies) | pagespeed.web.dev | production | 2026-12-09 |
| axe violations | 0 (app shell, full planner journey) | `expectAccessible` in tests | local | 2026-12-09 |
| npm audit | 0 vulnerabilities at install | `npm i` | local | 2026-12-09 |

| Live plan (non-demo input) | 200, 5 AI calls, 4.5 s server time, 9 checks passed, 2 fixed by code | `curl -N POST /api/plan` | production | 2026-12-09 |
| Live browser journey (workshop example) | plan in 5.0 s, 5 calls, 5 AI concerns, no app console errors | Chrome | production | 2026-12-09 |
| Local real-AI plans | 5 calls each, 1.4–2.3 s per call, 6–12 s per plan | Vitest + real key | local | 2026-12-09 |

## History
