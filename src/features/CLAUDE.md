# src/features/ (one folder per capability)

- Folder per user-facing capability, e.g. `features/analysis/`. Keep each file under 150 lines.
- Keep `features/README.md` as an index table: feature | owns | entry points | tests.
- Business rules belong in `src/domain`; a feature only wires domain results to UI.
- Stateful components that depend on a route param get `key={param}` so state resets on navigation.
