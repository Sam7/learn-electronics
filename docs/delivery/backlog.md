# Delivery backlog

Ordered, dependency-aware. Implement unblocked tasks as reviewed vertical slices. E-002 and E-004 research can parallelize after E-001; E-003 uses findings of both. Prioritize uncertainty reduction and one excellent vertical slice. No bulk lesson authoring until stage quality validated.

| ID | Task | Depends on | Acceptance evidence |
|---|---|---|---|
| E-001 | Bootstrap and validate harness | — | npm install and commit lockfile; real check pass; prove boundary guard rejects bad import/cycle and accepts good one; inspect OpenCode version/agent discovery and read-only reviewer permissions; actual independent review; record blockers. |
| E-002 | ngspice WASM technical spike | E-001 | Pin EEcircuit or alternative ngspice WASM; real browser/worker DC divider + LED + RC, correct vector sign/units, repeated calls, invalid/floating circuits, startup/build/bundle/time metrics, Safari/iPad status, licenses/provenance; decision report and review. No custom fallback. |
| E-004 | Curriculum stress test | E-001 | Revised map, prerequisites, gate/rubric, six sample lessons with positive/alternate/negative fixtures, required engine features, misconceptions and MVP; independent review. Reconcile engine constraints with E-002 before finalizing E-003. |
| E-003 | Domain modelling workshop | E-002, E-004 | Glossary, aggregate/state ownership, intuitive API call sites, invariants, reference/error semantics, serialization, architecture rules and accepted ADRs. Counterexamples reviewed by independent architect/reviewer. No speculative implementation. |
| E-005 | Circuit domain and compiler | E-003 | TDD physical board/part/wire invariants, union-find nets, split rails, reference and mapping, equivalent circuits, public API and catalog; no React or vendor code in domain. |
| E-006 | Real simulation adapter and diagnostics | E-005 | ngspice typed worker adapter, validated model catalog, real browser integration tests, known analytical golden circuits and invalid cases, revision/cancellation; no fabricated values. Add CI real-solver test. |
| E-007 | Interactive SVG workbench | E-005, E-006 | Battery/resistor/LED/switch/board/wires, snap, place, rotate, delete, undo, X-ray, run, responsive touch/keyboard, Playwright smoke. Reusable editor not per-page. |
| E-008 | Measurement and model ratings | E-006, E-007 | Volt/current probes, correct sign/units, invalid meter mode, component ratings and verified feedback. Ensure current measurement models circuit loading/insertion as appropriate. |
| E-009 | Learning runtime and assessment | E-003, E-006, E-007 | Lesson schema, generic step renderer, predict/reveal, scenario cloning, behavioral assertions, hint, stage gate, progress; positive/negative/alternate fixture tests. |
| E-010 | First excellent complete stage | E-008, E-009 | Reviewed 6–8 lessons or revised stage size, complete learn/predict/build/debug/gate path, real-user usability feedback where available; no starter auto-pass. |
| E-011 | Core DC curriculum | E-010 | Incremental reviewed batches, 20–30 lessons or approved revised target, multimeter/debug/free build, actual tests and model references. |
| E-012 | Capacitors and time-domain workbench | E-011 | Actual transient simulation, time controls, initial conditions and plots, RC golden tests, scoped first timing lesson. |
| E-013 | Transistors and digital progression | E-012 | Verified models, thresholds, circuit behavior and gates; no separate logic simulator presented as real circuit physics. |
| E-014 | Memory, oscillation and capstones | E-013 | Real model/timing evidence, reviewed stage gates and independent design exercises. |
| E-015 | Release validation | E-011 (MVP); E-014 (full) | Browser/tablet matrix, accessibility, performance, persistence/recovery, licenses, curriculum and physics sign-off, deployment decision. |
| E-016 | Harness calibration | First five completed tasks | Review token/cost/time where available, review findings and defect escapes; remove low-value rules, add only evidenced guards; document changes. |

E-001 should not begin implementation of physics or curriculum. E-002 spike code may be disposable and must be explicitly identified. The accepted ngspice direction and E-003/E-004 product decisions authorize implementation. Escalate only a genuinely material scope change, an unresolved accuracy trade-off, or a release decision beyond that standing authorization. Update progress as evidence is collected, never tick off aspirational work.
