# Features

| Feature | Owns | Entry points | Tests |
|---|---|---|---|
| `plan-form` | Event form, field errors, three example tickets | `PlanForm.tsx`, `FormFields.tsx`, `examples.ts` | `src/features/planner/planner.test.tsx` |
| `instant` | Feasibility gate and per-guest quantity sheet, shown before any AI call | `InstantFacts.tsx` | `planner.test.tsx` |
| `agent-theatre` | Live lanes for Mastermind, Workhorse, Devil's Advocate; sent-back and fixed entries; cancel | `AgentTheatre.tsx`, `LaneEntry.tsx`, `use-plan-run.ts` | `planner.test.tsx` |
| `plan-view` | Plan tabs (schedule, budget, checklist, checks, quantities), what-if sliders, exports, delete | `PlanView.tsx`, `SectionViews.tsx`, `ChecksView.tsx`, `WhatIf.tsx`, `ExportBar.tsx` | `planner.test.tsx` |
| `planner` | The journey: form → gate → theatre → plan; saving and restoring the session | `Planner.tsx`, `ChunkErrorBoundary.tsx` | `planner.test.tsx` |
