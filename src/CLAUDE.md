# src/ (the browser app)

- Pages compose features; features own their components and hooks; shared primitives live in `components/ui/`.
- The UI never decides: it calls `src/domain` functions and shows their results with the reason.
- All network calls go through `lib/api-client.ts`, which validates replies with `src/schemas`.
- Every component file: 4-part header with `States:` and `A11y:` notes; props documented on their type.
- Every async state is designed: loading (skeleton or progress text), empty, error with a next action.
- Accessibility: real buttons/links/inputs, labels, `aria-live` for status, focus-visible, ≤ 300 ms motion.
- Each new page or component gets a test with `expectAccessible(container)`.
