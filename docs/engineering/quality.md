# Mechanical quality gates

`npm run check:seed` (Node only) validates internal Markdown links, JSON syntax in selected files, task IDs/progress consistency and seed catalog paths. `npm run check` additionally runs strict TypeScript, ESLint, dependency-cruiser, Vitest, Vite build. CI runs this after lockfile exists. Do not mark pass if dependencies unavailable. Add tests for guardrails at E-001 with intentionally forbidden imports and cycles; prove they fail. Browser integration becomes mandatory when a real interactive capability exists. No false claim of existing simulator tests.

## Hard gates

Type errors, linter correctness violations, circular dependencies, forbidden module dependencies, deep imports across module boundaries, non-passing tests/build, broken docs links. Dependency-cruiser config checks internal imports (including type imports) and selected prohibited externals in domain; review remains needed for indirect globals, dynamic imports and semantic layering. Add targeted hard rule when repeatedly violated, with positive/negative fixture. Do not evade guard by moving code to wrong module or hiding import via arbitrary dynamic expression.

## Advisory signals

ESLint complexity warning above 10, max nesting above 3, function lines above 60 (nonblank/noncomment), file lines above 300, params above 5. These initial heuristics are not absolute. `npm run metrics` uses same lint output, inspect warnings and affected functions; no hard fail for warnings. A domain model may legitimately contain a complex dispatch; prioritize clear responsibility. No slicing into meaningless functions to satisfy a number. Check actual fan-in/out/dependency graph via `npm run graph` (JSON to stdout). Review new dependency cycles and broad API surface. Consider Knip unused export/dependency analysis after real module growth; don't introduce additional tooling now merely because available. No fixed test coverage threshold until baseline and critical paths known.

Quality reports should summarize actual warning counts, key changes and actionable debt (with concrete impact). Avoid status dashboards that nobody reads. Reassess thresholds after five tasks; record exceptions narrowly when needed. Mechanical checks cannot prove architecture semantics or that an independent model reviewed the work. A review receipt documents what happened; don't fake it.
