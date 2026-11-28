# Testing strategy

Test-first for behavioural changes: failure reason, minimal implementation, green, refactor. Test observable behavior and invariants, not private methods. Fixtures should be independently specified, not derived using the same algorithm as production. The repository has domain and application unit tests, a real ngspice browser-worker integration probe, and a production-built workbench browser smoke suite; remaining layer coverage is listed below.

| Layer | Test focus | Tool |
|---|---|---|
| Domain | placement, equivalent nets, polarity, references, valid quantities, no mutation | Vitest |
| Application | scenarios, revisions, stale result handling, cancellation, progress gates | Vitest with typed fake only at adapter boundary |
| Adapter | real ngspice WASM, netlist grammar, actual vector signs/units, failures, repeat runs | integration in browser worker |
| Physics | independently computed analytic values, model-specific tolerances, KCL and power conservation | real solver tests |
| Curriculum | starter/solution/alternative/wrong fixtures, prerequisites, gate accuracy | schema and integration tests |
| UI | touch, keyboard, wiring, run and hidden results, undo, restart and progress | `npm run test:workbench` (Chromium); `node tests/workbench/probe.mjs webkit` (WebKit) |
| Learning UI | prediction reveal, gated evidence, repair/transfer, reload and local progress | `npm run test:learning` (Chromium); `node tests/learning/probe.mjs webkit` (WebKit) |

## Golden circuits

- Ideal 5 V across 1 kΩ: 5 mA, 25 mW. Two 1 kΩ series: 2.5 mA, 2.5 V each, 6.25 mW each. Parallel: 5 mA each, 10 mA total. Equal divider: midpoint 2.5 V. Loaded divider: with another 1 kΩ to ground at midpoint, output 5/3 V.
- Open ideal switch: no branch current; if finite resistance, assert appropriate leakage. Contradictory ideal voltage sources and directly shorted ideal source: invalid/indeterminate, not fabricated finite value. Floating isolated branch: no absolute reference reading. Valid connected portion may still work if mathematically justified.
- Reverse LED: leakage and limits dependent on model; check against independently verified device model and current thresholds. Proper LED model fixture with known source, resistor and current range. Power rating diagnostics independent of solver optical/thermal model.
- RC ideal step 5 V, 1 kΩ, 1000 µF, initial 0 V: tau=1s, at 1s 5(1-e^-1)≈3.1606 V, at 5s ≈4.9663 V. Discharge from 5 V at 1s 5/e≈1.8394 V. Assert tolerances and sample interpolation, not exact solver timestep.
- Net compilation property cases: equivalent hole group, ordering permutation, wire crossing, explicit split rail, duplicate wire, detached part, different physical layouts yielding equivalent nets. KCL residual and signed power conservation where model and numeric tolerance permit.

## What must be reviewed

Did red fail for the right reason? Could a stub that always succeeds pass these tests? Are expected values independent? Do negative and boundary cases assert specific semantics? Is a real solver integration test present for electrical adapter changes? Did tests accidentally constrain valid alternate circuit arrangements? Is a test only mocking the code under test? Avoid coverage target theatre; add coverage report after meaningful domain exists. Mutation testing (e.g. Stryker) only if escaped logic defects justify it; do not add initially.

Run targeted `npm test -- <test path>` during red/green; final `npm run check`. The production-built browser suites at E-006, E-007 and E-009 run in CI. Never imply omitted browser/device tests ran. Record actual commands and outcomes in receipt.
