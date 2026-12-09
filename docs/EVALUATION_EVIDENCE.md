# Evaluation evidence

Only measured values, each with the command and date. Superseded values move to the History section.

| Metric | Result | Command | Environment | Date |
|---|---|---|---|---|
| Tests (total / passed / failed) | 112 / 112 / 0 | `npm run verify` | local | 2026-12-09 |
| Coverage (statements / branches / functions / lines) | 92.50 / 87.52 / 92.78 / 93.15 % (src/domain 100% lines) | `npm run verify` | local | 2026-12-09 |
| Initial JS (gzip) | 1.73 kB landing, 111.11 kB workspace before a run (limit 120 kB each) | `npm run size` | build | 2026-12-09 |
| PageSpeed mobile / desktop | No scores returned (web interface could not resolve host, public API returned HTTP 429 for both strategies) | pagespeed.web.dev | production | 2026-12-09 |
| axe violations | 0 (app shell, full planner journey) | `expectAccessible` in tests | local | 2026-12-09 |
| npm audit | 0 vulnerabilities at install | `npm i` | local | 2026-12-09 |
| Live plan (non-demo input) | 200, 5 AI calls, 4.5 s server time, 9 checks passed, 2 fixed by code | `curl -N POST /api/plan` | production | 2026-12-09 |
| Live browser journey (workshop example) | plan in 5.0 s, 5 calls, 5 AI concerns, no app console errors | Chrome | production | 2026-12-09 |
| Local real-AI plans | 5 calls each, 1.4–2.3 s per call, 6–12 s per plan | Vitest + real key | local | 2026-12-09 |

| Workshop browser run after the route split | Original run 18.9 s, 6 AI calls, 7 checks passed, 1 finding for the organiser, 5 suggestions. Repeat returned a cached plan. | Chrome, workshop ticket | production | 2026-12-09 |
| Workspace interaction | Arrow keys selected all five tabs. Downloaded budget CSV totalled ₹15,000. Calendar contained events. Refresh restored the plan, dark theme persisted, deletion cleared the saved plan. Zero console errors during the saved-plan check. | Chrome | production | 2026-12-09 |
| Responsive width | Document width matched 320 and 390 CSS pixels on the workshop plan. | Chrome | production | 2026-12-09 |

## History
