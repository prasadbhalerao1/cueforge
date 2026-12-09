# Security and responsible AI

Every control listed here is implemented in the repository and covered by tests.

## Transport, headers and origin defence

- **Same-origin architecture ([`vercel.json`](../vercel.json)):** the SPA and the Hono API deploy as one Vercel project (`D-001`), eliminating cross-origin credential flows and CORS exposure.
- **Security headers ([`vercel.json`](../vercel.json), [`server/app.ts`](../server/app.ts)):**
  - Static routes: `Content-Security-Policy` (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`), HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, and `X-Frame-Options: DENY`.
  - API routes: Hono `secureHeaders` sets `default-src 'none'` and `frame-ancestors 'none'`.
- **Origin and content-type guard ([`server/middleware/origin-check.ts`](../server/middleware/origin-check.ts)):** state-changing requests require an allowlisted `Origin` header (403 `FORBIDDEN_ORIGIN`) and `application/json` content type (415 `UNSUPPORTED_MEDIA_TYPE`).
- **Body and rate limits ([`server/config/limits.ts`](../server/config/limits.ts), [`server/middleware/rate-limit.ts`](../server/middleware/rate-limit.ts)):** JSON payloads are capped at `16 KB` (413 `PAYLOAD_TOO_LARGE`); client addresses are hashed with SHA-256 prefixes in memory for per-IP rate limiting (429 `RATE_LIMITED` with `Retry-After`) and never logged in clear text.

## Input validation, exports and browser privacy

- **Shared Zod v4 contracts ([`src/schemas/event.ts`](../src/schemas/event.ts), [`server/routes/plan.ts`](../server/routes/plan.ts)):** identical schemas validate the browser form and `POST /api/plan`, plus a server-side `Asia/Kolkata` "date not in the past" check.
- **Safe exports ([`src/domain/exports.ts`](../src/domain/exports.ts)):** CSV cells neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`) and `.ics` text escapes control characters and commas.
- **No accounts, browser-only storage ([`src/lib/storage.ts`](../src/lib/storage.ts)):** saved plans reside only in `localStorage`, are Zod-validated on load (corrupted payloads are discarded cleanly), and include a one-click **Delete saved plan** button.
- **No `dangerouslySetInnerHTML`:** every user-supplied and model-supplied string renders as plain React text.

## Responsible AI controls

- **Secrets isolation:** `GEMINI_API_KEYS` and `LANGFUSE_*` keys exist only in server environment variables (`server/config/env.ts`); the browser never receives or stores provider keys.
- **Prompt-injection fencing ([`server/agents/prompts/shared.ts`](../server/agents/prompts/shared.ts)):** organiser notes are capped at 800 characters, stripped of `<` and `>`, and placed inside `<untrusted_input type="organiser_notes">` with an explicit system rule to treat them as data only.
- **Zero unverified AI numbers:** all totals, contingency shares, time repacks, due dates, volunteer assignments and quantities come from pure code in [`src/domain/`](../src/domain/). LLM outputs pass `JSON.parse`, Zod schema validation, and ID grounding; ungrounded AI concerns are dropped, and AI findings are clearly marked `"Suggestion, not verified"`.
- **Privacy-preserving observability ([`server/adapters/langfuse.ts`](../server/adapters/langfuse.ts)):** OTLP spans record input hashes, prompt version, model, latency, token counts and verdicts — never raw user notes or event titles.
- **Dependencies:** `npm audit --audit-level=low` reported `0` vulnerabilities on `2026-12-09`.
