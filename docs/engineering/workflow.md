# Delivery workflow — rigorous, not bureaucratic

## Task sizes and gates

Every completed task gets one independent reviewer, including docs. Scale all other process to risk.

| Risk | Examples | Minimum process |
|---|---|---|
| Small | copy correction, targeted CSS, typo | inspect reuse and scope, relevant checks, short independent review, receipt |
| Standard | new activity, bug fix, UI interaction | brief intent, red/green/refactor, affected integration tests, full check, independent review |
| High | domain contracts, solver/model correctness, persistence format, dependency boundary, curriculum gate | design before code, architect/domain specialist, independent oracle tests, ADR if necessary, lead decision after independent review; escalate only material product-scope changes, irreversible release choices, or unresolved safety/accuracy trade-offs |

Task receipt is one compact record, not parallel design paperwork. Design notes belong in canonical docs. Work in small coherent slices; if a diff cannot be reviewed in one pass, split by capability. Do not introduce new feature dependencies to simplify an unrelated task. Routine reviewed commits and pushes to configured `origin` are authorized and expected for completed tasks. Publishing/release and destructive Git actions remain gated.

## Before coding

Read task acceptance, relevant source/docs, callers/tests and public catalog. Run baseline relevant checks. Search existing components and functions using `rg`, IDE references, catalog. Ask: which bounded context owns the invariant? Is this a new capability, composition, or extension of an existing interface? State 1–3 affected boundaries and tests. For high-risk changes design API call sites before internals; compare at least one simpler option. Do not demand human confirmation for ordinary reversible implementation choices.

## Implement

Red: write behavior test against acceptance criteria and show it fails for intended reason. Green: minimal change to satisfy. Refactor: improve names and boundaries with tests green; stop when readable. For docs/config, use a relevant validation or explicit reason TDD is not applicable. Keep reviewable changes; don't weaken constraints to make green. Use deterministic commands before another LLM. Do not mock away the very behavior under test.

## Review and stop

Run relevant checks and full check. Invoke independent reviewer with task ID, scope, actual changed files (including untracked), acceptance criteria, known concerns, base ref and test output. Reviewer must inspect the real diff and current architecture, not just summary. For design tasks review the actual proposed artifacts and counterexamples. Reviewer returns PASS / PASS_WITH_NOTES / BLOCKED and prioritized actionable findings. Implementer fixes blockers and relevant majors and requests re-review on changed scope. Maximum two repair rounds after initial review; if unresolved, mark BLOCKED and escalate. Suggestions never force endless polishing. If no actual review agent is available, seek human review; never forge review evidence or mark complete. Review is a decision, not a transcript dump.

## Token-aware delegation

Lead retains architectural ownership and integration. Use scout for scoped read-only repo exploration or dependency evidence; fixture-author for bounded test data or lesson draft; builder only for independent file-owned changes with clear contracts. Use architect for domain/high-impact design and reviewer for final task. Prefer cheaper locally available models for search, documentation extraction, routine fixture work; stronger models for ambiguity, physics and design. Do not launch a committee by default. No recursive delegation. A subagent returns findings and file paths, not copied logs. If two writers share files, sequence or isolate with separate Git worktrees; lead merges deliberately. Never have two agents edit the same file concurrently. Don't re-read all docs for each simple change.

## Harness tuning

After first five completed tasks, inspect receipts: cost/tokens when known, lead and reviewer attempts, time, defect escapes, recurring findings, unnecessary checks. If rule yields no value, simplify. If repeated finding is mechanically enforceable, add a narrow guard and regression test. Don't automate a speculative process before it is needed. Unrelated debt gets a backlog entry only when concrete user or maintenance impact exists.

## Commit and push

The user has authorized committing and pushing completed tasks to the configured `origin`. This authorization persists; do not ask again for routine task commits or pushes. After independent review, record the verdict, update progress and receipt, run the required final check, commit the task, and push its branch. Report the final task SHA and remote verification in the handoff; a self-referential receipt update is optional. If the remote rejects a push or no remote is configured, keep the verified local commit and report the exact blocker.

The user has also authorized reasonable architectural and technical decisions autonomously after independent review. Do not add human approval gates beyond those required by an explicit repository decision or genuinely material product/release decision. Treat stated product scope, non-commercial use and accepted solver direction as standing authorization. Consult the user only when a new irreversible release/publishing choice, material scope change, or unresolved safety/accuracy trade-off exceeds that authorization.
