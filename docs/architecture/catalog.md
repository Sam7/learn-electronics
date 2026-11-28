# Module and UI component catalogue

**Implemented** means source exists, not that all product functionality is delivered. Keep entries small: owner, entrypoint, purpose, typical caller. This is the discoverability source; use `rg`/IDE symbol search for details. Do not list every private helper. Update in the same task as public API changes.

## Actual seed inventory

| Owner | Entry | Purpose |
|---|---|---|
| App | `src/main.tsx` | Browser bootstrap |
| App | `src/app/index.tsx` | Single composition shell; no simulator |
| UI | `src/ui/index.tsx` | `SeedScreen`, honest bootstrap status |
| UI | `src/ui/styles.css` | Minimal seed presentation |

## Proposed — not implemented; validate in E-003

| Owner | Candidate API / UI | Intended responsibility |
|---|---|---|
| Circuit | BoardLayout, CircuitBoard, PartDefinition | Physical connectivity & placement invariants |
| Circuit | compileCircuit | Board snapshot → electrical model |
| Circuit | ModelCatalog | Versioned electrical models & ratings |
| Learning | Lesson, Activity, Scenario, Assertion | Declarative authored requirements |
| Learning | evaluateAssessment, Progress | Behaviour-based gates |
| Application | Simulator port, RunCircuit, AssessAttempt | Orchestration |
| Adapters | NgspiceWorkerAdapter, LocalProgressStore | Infrastructure |
| UI | Workbench, BreadboardView, WireView, PartRenderer | Reusable interaction/rendering |
| UI | PartPalette, PartInspector, InstrumentPanel | Reusable controls |
| UI | LessonStep, PredictionInput, FeedbackPanel | Shared lesson activity surfaces |
| Curriculum | lesson registry, fixtures | Data not pages |

Before adding public API ask: is there an existing capability, can composition solve this, which owner has the invariant, is the name natural at call site? Do not create one UI component per lesson. Private components are fine when they express a cohesive view concern, not simply to satisfy line limits.
