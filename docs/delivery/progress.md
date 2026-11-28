# Progress tracker

Last updated: 2026-11-28. The repository is a seed with E-001 independently reviewed and completed; the starter UI and checks remain scaffolding. Status values: TODO, IN_PROGRESS, BLOCKED, AWAITING_REVIEW, DONE. Update task row and link evidence receipt on completion.

| Task | Status | Evidence / next action |
|---|---|---|
| E-001 | DONE | [Receipt](receipts/E-001.md): lockfile committed; full check passed; guard accepted the valid public import and rejected forbidden import/cycle fixtures; OpenCode v2.1.4 profiles discovered; Codex subagent workflow documented; fresh independent PASS_WITH_NOTES, minor correction completed and re-reviewed. |
| E-002 | DONE | [Receipt](receipts/E-002.md): exact-pinned isolated browser-worker spike; Chromium/WebKit electrical, failure, recovery and repeat-run probes; provenance, metrics and explicit license/device gates; independent PASS after two minor harness corrections. Production redistribution and iPad Safari remain unverified. [Decision report](../research/ngspice-wasm-spike.md) |
| E-004 | DONE | [Receipt](receipts/E-004.md): revised prerequisite map and MVP, gate rubric, six sample fixture contracts and signed-current fixture; independent PASS_WITH_NOTES after one repair. Proposed content awaits product acceptance and later model/usability validation. |
| E-003 | DONE | [Receipt](receipts/E-003.md): reviewed domain/simulation/ADR proposal accepted by the user on 2026-11-28; implementation authorized. |
| E-005 | IN_PROGRESS | E-003 accepted. TDD circuit-board/connectivity/compiler slice underway; domain remains free of React/WASM/vendor code. |
| E-006 | TODO | Await compiler. |
| E-007 | TODO | Await simulation. |
| E-008 | TODO | Await workbench. |
| E-009 | TODO | Await contracts and workbench. |
| E-010 | TODO | Await learning runtime. |
| E-011 | TODO | Await first-stage validation. |
| E-012 | TODO | Await core curriculum. |
| E-013 | TODO | Await transient. |
| E-014 | TODO | Await digital. |
| E-015 | TODO | Await release readiness. |
| E-016 | TODO | After five completed tasks. |

## Current uncertainties

- EEcircuit wrapper runtime, actual data vectors, WASM packaging and iPad Safari support not verified.
- Domain contract and stage map are proposals; explicit review tasks exist.
- Dependency lockfile and OpenCode runtime verification are E-001.
- No actual model files selected or license-audited.

See [backlog](backlog.md), [receipt template](receipt-template.md). Do not mark DONE without actual independent review and evidence; AWAITING_REVIEW is valid when blocked on reviewer.
