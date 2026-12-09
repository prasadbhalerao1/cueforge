# CLAUDE.md - Engineering rulebook for Cueforge

Read fully before touching code. Binding for every human and AI contributor. Then read `docs/SRS.md`, `docs/PLAN.md`.

## 1. Product in one paragraph
Cueforge helps a student organiser planning a college fest, workshop or party on a fixed budget to get a schedule,
budget split and checklist that are checked and ready to use. Today they plan in chats and spreadsheets and it fails
because overspending, clashing timings and forgotten items show up too late. The user gives event type, date, budget,
guests; deterministic code computes totals, times, quantities, due dates and checks; the LLM only drafts items and
explains risks.

## 2. Non-negotiable principles
1. **AI reads and explains. Code decides. The user confirms.** No number, status, score or ranking comes from an LLM.
   LLM output is untrusted: schema-validated, grounded against the input, with a labelled fallback.
2. **Every output is explainable:** show the input used, the rule applied, the source.
3. **No fake certainty.** No made-up percentages or "verified" claims we cannot check.
4. **Honest fallbacks.** If an external API fails, the app still works and says what was skipped.
5. **No dead UI.** Every visible control works. No "coming soon", TODOs or stubs on `main`.
6. **Premium UI.** Accessibility is built into the effects (tokens, focus-visible, reduced motion), never by removing design.
7. **Motion ≤ 300 ms**, durations only from `src/styles/motion.ts`.
8. **Zero console errors/warnings** on every route and state. Every failure shows a designed UI state.
9. **Truthful docs.** Never write a metric that was not measured. Docs describe only what exists.
10. **Works on any input.** Never special-case the demo account or sample data.

## 3. Stack (fixed: change only with a DECISIONS.md entry)
Vite + React 19 + TypeScript strict + Tailwind v4 · Hono API as one Vercel function (`api/index.ts` → `server/app.ts`) ·
Zod v4 contracts in `src/schemas` shared by UI and API · Vitest + Testing Library + MSW + vitest-axe ·
Gemini via `@google/genai` (JSON mode) when the product needs AI · Vercel (one project, same origin, no CORS).
Before using a third-party API, read its installed type definitions in node_modules, not memory.

## 4. Folder ownership (each folder has its own CLAUDE.md with local rules)
```
src/domain/       pure decisions: no I/O, React, clock or randomness (receive `now`). 100% coverage.
src/schemas/      zod contracts shared by UI and API.
src/features/     one folder per user-facing capability (components + hooks), each with a README.
src/components/ui/ reusable primitives only (Button, Field, Dialog, StatusPill...).
src/lib/          api-client.ts (the ONLY place the UI calls fetch) and small UI helpers.
src/styles/       tokens.css (contrast-tested), motion.ts (≤ 300 ms), globals.css.
server/           Hono app: app.ts (composition), config/, lib/ (AppError, logger, rate limiter), middleware/,
                  services/ (use cases), adapters/ (external APIs, AI). The ONLY place with secrets and network I/O.
api/index.ts      Vercel entry; no logic.
docs/             ARCHITECTURE, DECISIONS, PROMPTS, EVALUATION_EVIDENCE (+ SRS, PLAN).
.kit/             the build playbook (git-ignored). Read 00-START-HERE.md first.
```
Dependency direction: features → domain/schemas; server → domain/schemas. Domain imports nothing else.
Enforced by ESLint `no-restricted-imports` and `server/architecture.test.ts`.

## 5. Code rules (lint-enforced)
- **File ≤ 150 lines** (hard cap 200; UI screens ≤ 200). Function ≤ 40 lines. Complexity ≤ 10. Params ≤ 3 (options
  object beyond). Depth ≤ 3. **No positional boolean flags.**
- **Every file starts with a header** (purpose / owns / does not / why). **Every export has JSDoc** with @param/@returns,
  @example on non-trivial domain functions. Write them WITH the code, never at the end.
- No `any`, no `as` casts (except `as const`), no `!`. `strict` + `noUncheckedIndexedAccess`.
- No `console.*` (server uses the logger; client shows errors in UI). No magic numbers: `constants.ts` with a why-comment.
- One error type (`AppError`) mapped to HTTP in one place. Never leak stack traces.
- Render all user/external/AI text as plain text. Never `dangerouslySetInnerHTML`.
- One owner per decision: never re-derive a domain result in the UI.
- No dead code, commented-out code, unused exports or deps (knip must pass).

## 6. File header (every file)
```ts
/**
 * @file <What this file is, one line>.
 * Owns: <what it is responsible for>.
 * Does not: <what it must not do / who does that instead>.
 * Why: <the reason this design exists>.
 */
```

## 7. Commits
- Conventional Commits. Each commit = one working, tested unit (lint + typecheck + tests green). No WIP spam.
- Body explains the decision, the rejected alternative and the risk handled.
- **NEVER add Co-Authored-By: Claude or any AI attribution.**
- Before commit: `git diff --check`; grep staged diff for secrets (`AIza|ghp_|github_pat_|sk-|pk-`). Never commit `.env*`
  (except `.env.example`), coverage, dist.
- Single branch `main`. Never force-push or rewrite history.

## 8. Definition of done
1. `npm run verify` green (lint, format check, headers, typecheck, knip, tests + coverage, build, size).
2. UI: keyboard path works, axe test added, both themes, 320px layout.
3. Docs updated where behaviour changed; README requirement table still true.
4. Committed and pushed; deployed slice checked on the live URL.

## 9. Working style
- No subagents. Token-efficient: read only what you need, batch tool calls.
- Real end-to-end check (browser, real AI key) before declaring a feature done.
- When blocked: pick the documented fallback, note it in `docs/DECISIONS.md`, continue.
