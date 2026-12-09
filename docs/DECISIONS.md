# Decisions

| ID | Decision | Rejected alternative | Why |
|---|---|---|---|
| D-001 | One Vercel project: SPA + one Hono function under /api | Separate frontend and API projects | Same origin (no CORS), one deploy, less surface |
| D-002 | Decisions in pure `src/domain` functions; the LLM only extracts/explains | Let the model score or rank | Deterministic, testable, explainable outputs |
