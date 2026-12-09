# Accessibility

Accessibility is enforced in design tokens, component primitives, automated `vitest-axe` assertions, and live Lighthouse and keyboard checks.

## Contrast and visual system

- **Light and dark tokens ([`src/styles/tokens.css`](../src/styles/tokens.css)):** light mode is the default, with a persistent `[data-theme="dark"]` switch ([`src/ThemeToggle.tsx`](../src/ThemeToggle.tsx)) that exposes `aria-pressed`.
- **Automated contrast verification ([`src/styles/tokens.test.ts`](../src/styles/tokens.test.ts)):** tests all 11 foreground/background colour pairs (including `ink`, `ink-muted`, `accent`, `accent-ink`, `ok`, `warn`, `danger`, and the offline banner) in both light and dark themes against the WCAG AA `4.5:1` ratio.
- **Typography and status:** status indicators always combine an icon and explicit wording (`Passed`, `Auto-fixed`, `Needs you`, `Suggestion, not verified`), never colour alone.

## Keyboard, focus and assistive technology

- **Landmarks and skip link ([`src/App.tsx`](../src/App.tsx), [`src/SiteChrome.tsx`](../src/SiteChrome.tsx)):** every route provides a skip link to `#main`, sticky `<header>`, single `<h1>`, and a status `<footer role="status">`.
- **Form errors ([`src/components/ui/Field.tsx`](../src/components/ui/Field.tsx), [`src/features/plan-form/PlanForm.tsx`](../src/features/plan-form/PlanForm.tsx)):** every input uses native controls, associated `<label>`, `aria-describedby` for hints/errors, `aria-invalid`, and programmatic focus on the first invalid control on submit.
- **Agent theatre & live updates ([`src/features/agent-theatre/AgentTheatre.tsx`](../src/features/agent-theatre/AgentTheatre.tsx)):** a single `aria-live="polite"` status line announces major agent progress; the theatre heading takes focus on run start, and the plan heading takes focus when ready (`tabindex="-1"` suppresses mouse focus rings while `:focus-visible` remains sharp for keyboard users).
- **Accessible widgets & table alternatives ([`src/features/plan-view/`](../src/features/plan-view/)):** Radix Tabs support full `ArrowLeft` / `ArrowRight` / `Home` keyboard navigation; the decorative stacked budget bar (`aria-hidden="true"`) is paired with a semantic `<table>` with `scope="col"` headers; `TickingValue` exposes final numbers immediately in `.sr-only`.

## Motion and responsive layout

- **Reduced motion ([`src/styles/motion.ts`](../src/styles/motion.ts), [`src/styles/globals.css`](../src/styles/globals.css)):** all transitions stay within `150–250 ms` (ceiling `300 ms`), use transform-only entry (`rise`) without hiding text at opacity `0`, and disable animations/transitions under `@media (prefers-reduced-motion: reduce)`.
- **Touch targets and 320 px responsiveness:** interactive controls use `min-h-11` (`44 px`); agent lanes and layouts stack cleanly down to `320 px` (`scrollWidth === innerWidth` verified on both `/` and `/plan`).
- **Measured scores (`2026-12-09`):** `0` `vitest-axe` violations across `/` and `/plan` (both themes) and `100` Lighthouse Accessibility on `/`, `/plan` and `/plan/run` (mobile and desktop).
