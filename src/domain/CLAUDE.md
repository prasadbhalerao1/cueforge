# src/domain/ (pure decision logic)

- Pure functions only: no React, no fetch, no Node APIs, no `Date.now()` or `Math.random()` (receive them as inputs).
- Every number, score, status or ranking the product shows is computed here, never by the LLM.
- Thresholds and weights are named constants with a why-comment.
- 100% line/function coverage (enforced). Use table-driven `it.each` boundary tests.
- Exported functions have JSDoc with `@param`, `@returns` and an `@example`.
- Relative imports here and in `src/schemas` use `.js` extensions: the server imports these files and runs as Node ESM.
