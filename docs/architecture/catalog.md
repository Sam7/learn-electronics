# Module and UI component catalogue

**Implemented** means source exists, not that all product functionality is delivered. Keep entries small: owner, entrypoint, purpose, typical caller. This is the discoverability source; use `rg`/IDE symbol search for details. Do not list every private helper. Update in the same task as public API changes.

## Actual seed inventory

| Owner | Entry | Purpose |
|---|---|---|
| App | `src/main.tsx` | Browser bootstrap |
| App | `src/app/index.tsx` | Single composition shell; no simulator |
| UI | `src/ui/index.tsx` | `SeedScreen`, honest bootstrap status |
| UI | `src/ui/styles.css` | Minimal seed presentation |
| Circuit | `src/domain/circuit/index.ts` | `CircuitBoard` validates immutable edits and restores reference-only saves against trusted layout/definitions; `inspectConnectivity` derives physical nets; `compileCircuit` maps ordered element terminals and reference; `equivalentCircuits` compares corresponding electrical topology. |

## Proposed — accepted for implementation in E-003; not yet implemented

| Owner | Candidate API / UI | Intended responsibility |
|---|---|---|
| Circuit (`src/domain/circuit/index.ts`) | prepareCircuit | E-006 analysis-specific electrical projection with model-aware reference diagnostics |
| Circuit (`src/domain/circuit/index.ts`) | ModelCatalog | Versioned electrical models, terminal order and ratings; preparation caller |
| Learning (`src/domain/learning/index.ts`) | Lesson, Activity, Attempt, Scenario, Assertion | Declarative requirements and frozen submission scenarios; curriculum and assessment callers |
| Learning (`src/domain/learning/index.ts`) | evaluateAssessment, Progress | Role-bound, behavior-based gates and versioned progress; application caller |
| Application (`src/application/index.ts`) | Simulator port, RunCircuit, AssessAttempt | Typed execution, revision ownership and orchestration; app composition and UI callers |
| Adapters | NgspiceWorkerAdapter, LocalProgressStore | Infrastructure |
| UI | Workbench, BreadboardView, WireView, PartRenderer | Reusable interaction/rendering |
| UI | PartPalette, PartInspector, InstrumentPanel | Reusable controls |
| UI | LessonStep, PredictionInput, FeedbackPanel | Shared lesson activity surfaces |
| Curriculum | lesson registry, fixtures | Data not pages |

Before adding public API ask: is there an existing capability, can composition solve this, which owner has the invariant, is the name natural at call site? Do not create one UI component per lesson. Private components are fine when they express a cohesive view concern, not simply to satisfy line limits.
