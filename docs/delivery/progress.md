# Progress tracker

Last updated: 2026-11-29. E-001 through E-009 are completed and independently reviewed; remaining curriculum tasks are future work. Status values: TODO, IN_PROGRESS, BLOCKED, AWAITING_REVIEW, DONE. Update task row and link evidence receipt on completion.

| Task | Status | Evidence / next action |
|---|---|---|
| E-001 | DONE | [Receipt](receipts/E-001.md): lockfile committed; full check passed; guard accepted the valid public import and rejected forbidden import/cycle fixtures; OpenCode v2.1.4 profiles discovered; Codex subagent workflow documented; fresh independent PASS_WITH_NOTES, minor correction completed and re-reviewed. |
| E-002 | DONE | [Receipt](receipts/E-002.md): exact-pinned isolated browser-worker spike; Chromium/WebKit electrical, failure, recovery and repeat-run probes; provenance, metrics and explicit license/device gates; independent PASS after two minor harness corrections. Production redistribution and iPad Safari remain unverified. [Decision report](../research/ngspice-wasm-spike.md) |
| E-004 | DONE | [Receipt](receipts/E-004.md): revised prerequisite map and MVP, gate rubric, six sample fixture contracts and signed-current fixture; independent PASS_WITH_NOTES after one repair. Proposed content awaits product acceptance and later model/usability validation. |
| E-003 | DONE | [Receipt](receipts/E-003.md): reviewed domain/simulation/ADR proposal accepted by the user on 2026-11-28; implementation authorized. |
| E-005 | DONE | [Receipt](receipts/E-005.md): immutable physical board, trusted versioned save/restore, union-find connectivity and ordered element compiler; 13 circuit tests; independent PASS_WITH_NOTES after one repair. |
| E-006 | DONE | [Receipt](receipts/E-006.md): validated DC model catalog/projection, typed simulator session and real ngspice worker; 45 unit tests, Chromium 149 and WebKit 26.5 pass; CI real-solver test added; independent PASS_WITH_NOTES after one prototype-key repair. Learner-facing UI, Safari/iPadOS and production redistribution remain unverified/gated. |
| E-007 | DONE | [Receipt](receipts/E-007.md): reusable breadboard editor, actual DC run, responsive keyboard/touch and production Playwright smoke; Chromium and WebKit passed; independent PASS_WITH_NOTES after one repair round. |
| E-008 | DONE | [Receipt](receipts/E-008.md): signed voltage probes, series ideal ammeter, invalid-mode guidance and catalog-driven conditional resistor power feedback; 50 tests, Chromium 149 and WebKit 26.5 keyboard/touch probes pass; independent PASS_WITH_NOTES after one repair round. |
| E-009 | DONE | [Receipt](receipts/E-009.md): declarative lesson runtime, real-solver scenario assessment, versioned progress and a separate repair/transfer rehearsal; 61 unit tests, Chromium/WebKit learning probes and Chromium workbench probe pass; independent PASS_WITH_NOTES after two repair rounds. |
| E-010 | TODO | Ready: author and validate the complete first stage. |
| E-011 | TODO | Await first-stage validation. |
| E-012 | TODO | Await core curriculum. |
| E-013 | TODO | Await transient. |
| E-014 | TODO | Await digital. |
| E-015 | TODO | Await release readiness. |
| E-016 | DONE | [Receipt](receipts/E-016.md): audited E-001–E-006; retained reviews, test-first and bounded repair gates; aligned Codex authorization for autonomous reversible decisions and routine reviewed pushes; kept OpenCode push restriction scoped; no new mechanical guard justified. Independent PASS after one documentation repair. |

## Current uncertainties

- Desktop Safari, iPadOS Safari, target-device performance and memory remain unverified.
- The E-006 worker supports DC operating points only and is wired into the E-007/E-008 workbench; probes and an ideal zero-burden ammeter are implemented. The ammeter has no burden model; transient analysis remains future work.
- Power-rating feedback covers only the documented MRS16 model at P70, based on nominal solver power; it does not simulate resistance tolerance, heat flow, temperature rise or damage.
- E-009 is a narrow runtime slice: transfer assertions reuse repair thresholds, the read-only text alternative does not state switch position, and the one-scenario observation lesson still says “both scenarios.” Full Stage 1 and broader curriculum remain future work.
- Release compliance for the tested wrapper binary, exact corresponding source/build inputs and embedded model redistribution remains unverified; development use is authorized.
- Broader curriculum and release validation remain ahead in the backlog.

See [backlog](backlog.md), [receipt template](receipt-template.md). Do not mark DONE without actual independent review and evidence; AWAITING_REVIEW is valid when blocked on reviewer.
