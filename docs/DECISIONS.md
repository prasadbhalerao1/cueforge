# Decisions

| ID | Decision | Rejected alternative | Why |
|---|---|---|---|
| D-001 | One Vercel project: SPA + one Hono function under /api | Separate frontend and API projects | Same origin (no CORS), one deploy, less surface |
| D-002 | Decisions in pure `src/domain` functions; the LLM only extracts/explains | Let the model score or rank | Deterministic, testable, explainable outputs |
| D-003 | Agent orchestration with LangGraph JS `StateGraph` (mastermind → workhorse → devilsAdvocate ⇄ revise → finalize) | Hand-written loop of three LLM calls | The send-back edge and its stop rule (max 2 revisions, 8-call cap, 25 s deadline) live in one visible place; nodes are small tested functions. Risk: bundle/cold start, kept small by running nodes with `invoke` and streaming our own typed events instead of LangGraph's untyped stream. |
| D-004 | Devil's Advocate checks with code every round; the LLM review runs once on the final plan | LLM critic each round | Research (Huang et al. 2023 "LLMs cannot self-correct reasoning yet"; MAST 2025) shows critique needs an external verifier. Code is that verifier, at zero AI cost. Opinions are shown in a separate "AI opinion, not verified" lane. |
| D-005 | Code repairs first (scale budget, repack times, add mandatory tasks); only judgement calls (food under the per-guest minimum) go back to Workhorse as a small patch | Send every failure back for a full redraft | Fewer calls (typical plan 5), exact numbers, and the send-back is reserved for what needs judgement. |
| D-006 | Workhorse drafts schedule, budget and checklist as three parallel calls; each falls back to the template on its own | One big call, or one call per item | Parallel keeps latency at one call's time; per-section fallback means one failure never loses the plan. |
| D-007 | Lead times are enums (`1-week`, `2-weeks`...) mapped to days by code | Model returns dates | Dates and deadlines always come from tested code. |
| D-008 | Langfuse over its OTLP/HTTP endpoint with plain `fetch` | Langfuse SDK / LangChain callback | No SDK in the cold start; traces carry prompt id, model, latency, tokens and verdict only (no user text). The legacy ingestion endpoint returned 410, so OTLP is the supported path. |
| D-009 | Shared `src/domain` and `src/schemas` use `.js` import extensions | `.ts` extensions like the UI | The server imports them and runs as Node ESM on Vercel. |
| D-010 | Stay on Vercel | Google Cloud Run | Already deployed with git-push deploys and a 60 s streaming function; moving would cost time with no scoring gain. |
| D-011 | `NODEJS_HELPERS=0` on Vercel | Re-serialising `req.body` in `api/index.ts` | Vercel's Node helpers consumed POST bodies before Hono read them, so `/api/plan` hung until the 60 s timeout (seen in production 2026-12-09); turning the helpers off lets `@hono/node-server` read the raw stream. |
