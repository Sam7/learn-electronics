# Module and UI component catalogue

**Implemented** means source exists, not that all product functionality is delivered. Keep entries small: owner, entrypoint, purpose, typical caller. This is the discoverability source; use `rg`/IDE symbol search for details. Do not list every private helper. Update in the same task as public API changes.

## Implemented inventory

| Owner | Entry | Purpose |
|---|---|---|
| App | `src/main.tsx` | Browser bootstrap |
| App | `src/app/index.tsx` | Composition root owns immutable board history/revision, simulation cancellation and stale-result handling; supplies trusted starter board and model definitions. |
| App | `src/app/board.ts` | Versioned `breadboard-10@1` physical geometry and battery/resistor/generic-diode/switch/meter/rated-resistor definitions; starter is a real 5 V switched loop. |
| UI | `src/ui/index.tsx` | Reusable `Workbench`: named-hole placement/wiring, select/rotate/delete, undo, explicit reference, X-ray, voltage probes, inserted ammeter and typed simulator/rating results. It accepts the `breadboard-10@1` layout. |
| UI | `src/ui/styles.css` | Responsive workbench layout with scrollable socket board, 44 px hole targets and keyboard focus states. |
| UI tests | `src/ui/workbench.test.tsx`, `tests/workbench/` | Accessible workbench behavior plus production-built Playwright Chromium/WebKit smoke probes for keyboard, touch, solver results and edits. |
| Circuit | `src/domain/circuit/index.ts` | `CircuitBoard` validates immutable edits and restores reference-only saves; `inspectConnectivity` derives physical nets; `compileCircuit` maps ordered terminals and reference; `equivalentCircuits` compares topology; `operatingPointCatalog` and `prepareOperatingPoint` validate model metadata and prepare the DC projection with explicit reference and diagnostics; `assessPowerRating` compares solved absorbed power with a model's documented conditional limit. |
| Application | `src/application/index.ts` | `Simulator`, `SimulationRequest` and typed outcomes; `SimulationSession` rejects superseded or mismatched results; `voltageBetween` observes accepted solved nets with signed probe polarity; `assessResistorRatings` composes solved readings with a supplied catalog. |
| Application | `src/application/measurement.ts` | `AcceptedRun` binds compiled topology, prepared projection and accepted readings; helpers return signed voltage and typed per-resistor rating states. |
| Adapter | `src/adapters/index.ts` | `createNgspiceAdapter` creates the pinned worker adapter; `NgspiceAdapter` encodes DC SPICE, validates title/vector freshness and shape, and maps supported readings. Development/integration use only; redistribution remains gated. |
| Solver integration | `tests/solver/` | Production-built worker probes for Chromium and WebKit, including analytical DC, invalid circuits and same-shape stale raw output. |

## Proposed — accepted direction, not yet implemented

| Owner | Candidate API / UI | Intended responsibility |
|---|---|---|
| Learning (`src/domain/learning/index.ts`) | Lesson, Activity, Attempt, Scenario, Assertion | Declarative requirements and frozen submission scenarios; curriculum and assessment callers |
| Learning (`src/domain/learning/index.ts`) | evaluateAssessment, Progress | Role-bound, behavior-based gates and versioned progress; application caller |
| UI | PartPalette, PartInspector, InstrumentPanel | Reusable controls |
| UI | LessonStep, PredictionInput, FeedbackPanel | Shared lesson activity surfaces |
| Curriculum | lesson registry, fixtures | Data not pages |

Before adding public API ask: is there an existing capability, can composition solve this, which owner has the invariant, is the name natural at call site? Do not create one UI component per lesson. Private components are fine when they express a cohesive view concern, not simply to satisfy line limits.
