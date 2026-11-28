# Agent operating contract

Deliver Electronics Steps as a coherent product. Read `README.md`, `docs/architecture/overview.md`, `docs/delivery/backlog.md` and `docs/delivery/progress.md` first. For a task, follow the relevant links in `docs/README.md`; do not ingest every document or source file.

## Non-negotiables

- ngspice is the sole planned electrical solver. No homemade approximate fallback, no fabricated results. Keep the solver behind a typed port; verify component models and units.
- Respect domain boundaries and public APIs. UI renders state; domain owns electrical/learning invariants; adapters own WASM, storage and browser details. No page-specific copies of shared behaviours. Search the component/module catalog and existing code before creating anything.
- Prefer clear domain language, small cohesive APIs and ordinary TypeScript. Use classes where identity, lifecycle or invariants warrant them; prefer pure functions/value objects otherwise. No speculative factories, abstractions or dependency injection frameworks.
- Test-first for behavioural changes. Demonstrate a meaningful failing test, implement the smallest solution, refactor with green tests. Never weaken expected results, delete inconvenient tests, or pretend a command ran.
- Every completed task requires a fresh, independent `reviewer` subagent (or actual human reviewer if unavailable). Review the final diff, architecture, tests and acceptance evidence. The implementer cannot self-certify. Record findings and verdict in a task receipt.
- Run relevant checks during development, then `npm run check` before declaring completion. Update architecture/catalog/ADRs only when their truth changes; update progress and receipt every task. No invented progress.
- Keep changes scoped. At most two repair rounds after the first review; unresolved blockers remain blocked and are reported. Do not turn suggestions or metrics warnings into endless refactoring. Routine reviewed task commits and pushes to configured `origin` are authorized by the user and expected. Do not silently expand scope, publish/release, or perform destructive actions.

## Task loop

1. Select an unblocked backlog task; state outcome, dependencies, affected boundaries, likely reuse and evidence. For high-risk changes use the architect first.
2. Inspect existing APIs/callers/tests and catalog. Choose a narrow vertical slice. For obvious trivial changes, this can be two sentences.
3. Red → green → refactor; update docs/catalog if needed. Run checks. Delegate only independent, well-bounded work.
4. Send actual changed files/diff, task criteria and test evidence to `reviewer`. Fix blockers/majors, re-review changed scope. Stop after two repair rounds.
5. Save a receipt under `docs/delivery/receipts/`, update progress honestly. Report checks, remaining risks and next task. Do not start unrelated work.

Detailed rules: [workflow](docs/engineering/workflow.md), [design standards](docs/engineering/standards.md), [test strategy](docs/engineering/testing.md), [review rubric](docs/engineering/review.md), [OpenCode setup](docs/engineering/opencode.md).
