# server/ (the API)

- Order in `app.ts`: request id → secure headers → origin check (+ JSON-only) → body limit → rate limit → routes →
  error handler. Routes validate with zod, call a service, return a zod-shaped reply.
- One error type: `AppError` from `lib/app-error.ts` (add codes to its catalogue). Never leak stack traces.
- Network I/O only in `adapters/` (timeout, one retry on 5xx, mapped errors). Never log secrets, bodies or user text.
- Relative imports in server code use explicit `.js` extensions (Node ESM on Vercel).
- AI: see `.kit/09-AI-AND-PROMPTS.md` (prompt module, untrusted-input fence, schema + grounding, labelled fallback).
