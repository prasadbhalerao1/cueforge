# Architecture

## Design principle
**AI reads and explains. Code decides. The user confirms.** Every decision is a pure, tested function in `src/domain`.

## System diagram
```mermaid
flowchart LR
  UI[React SPA<br/>src/features] --> Client[src/lib/api-client.ts<br/>zod-validated replies]
  UI --> Domain[src/domain<br/>pure decisions]
  Client -->|same origin /api| MW[server middleware<br/>origin · JSON · body limit · rate limit]
  MW --> Routes[routes] --> Services[services] --> Domain
  Services --> Adapters[adapters<br/>timeout · retry · fallback] --> Ext[(External APIs / Gemini)]
```

## Request flow
<FILL: one numbered list for the main user journey>

## Boundaries enforced by tests
`server/architecture.test.ts` fails CI if `src/domain` uses I/O, React, the clock or randomness; if the UI imports
`server/`; or if any UI file other than `src/lib/api-client.ts` makes network requests.
