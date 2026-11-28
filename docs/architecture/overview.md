# Architecture overview

One Vite/React/TypeScript application with feature modules, not a monorepo or microservices. Domain-first, dependency direction inward. Static hosting; no backend. E-003 boundaries are accepted. E-005 implements the physical circuit board/compiler; E-006 implements validated DC preparation, a typed simulator/session port and an ngspice worker adapter. E-007 connects these through a reusable breadboard workbench with explicit reference, editing controls, X-ray and real DC readings. E-008 adds ideal voltage observation, a physically inserted zero-burden ammeter and catalog-backed conditional resistor power feedback. E-009 adds a declarative learning runtime, scenario assessment, versioned stage gates and persisted progress, exercised by one observation lesson and one switched-loop transfer rehearsal. The full first stage, broader curriculum and transient analysis remain future tasks.

```mermaid
flowchart TD
    App[app composition and routes] --> UI[ui workbench and lessons]
    App --> Adapters[adapters: ngspice worker and storage]
    UI --> Use[application: use cases and ports]
    Use --> Board[domain/circuit]
    Use --> Learn[domain/learning]
    Learn --> Board
    Adapters --> Use
    Adapters --> Board
    Content[curriculum data] --> Learn
    App --> Content
```

| Module path | Responsibility | Must not own |
|---|---|---|
| `src/domain/circuit/` | Physical board, parts, connectivity, electrical netlist and model identities | React, DOM, WASM, lessons |
| `src/domain/learning/` | Lesson definitions, attempts, assessment rules, progression | Browser storage, simulator implementation, graphics |
| `src/application/` | Use cases, orchestration, simulator and persistence ports, session revision | Rendering, engine internals |
| `src/adapters/` | ngspice WASM worker, result translation, persisted state | Curriculum policy or UI |
| `src/ui/` | Shared lesson and workbench rendering, input handling, accessible presentation | Physics, grading rules, WASM calls |
| `src/curriculum/` | Authored lesson data and fixtures | Bespoke views, solver calls |
| `src/app/` | Composition root, routes, dependency wiring | Domain algorithms |

Dependency policy (same module allowed, no cycles): domain/circuit imports only itself; domain/learning may import circuit; application may import domains; adapters may import application/domain; ui may import application/domain; curriculum may import domains; app may import all. Type-only imports also count. Cross-module callers use `index.ts` or `index.tsx` public entries; private modules stay private. `main.tsx` is an entrypoint, not a domain service. Enforced by `dependency-cruiser.cjs`; update rules deliberately alongside accepted ADR if boundaries change. Add package-specific external restrictions when needed, not an elaborate generalized framework. No generic `shared` dumping ground; extract a shared concept only when two owners genuinely share a stable invariant.

Current DC flow: immutable physical board snapshot → physical connectivity/compiler → `prepareOperatingPoint` with explicit reference and catalog validation → application `Simulator`/`SimulationSession` → adapter encodes SPICE → worker executes ngspice → adapter validates fresh output and maps finite voltages/currents → application correlates request, scenario and revision. Application measurement helpers map accepted physical holes to solved projected nets; resistor rating assessments combine these readings with the supplied versioned model catalog. Lesson scenario declarations clone immutable boards and feed real solver results to typed assertions; curriculum owns saved-board fixtures and stage policies, never engine calls. Browser progress adapter stores validated lesson/stage versions while solver output and active runs remain ephemeral. The adapter returns all supported DC readings; transient analysis is not implemented. See the [domain contract](domain.md) and [simulation contract](simulation.md).

`docs/architecture/catalog.md` lists actual reusable modules and planned candidates separately. New reusable public APIs must be recorded with owner, example, and entrypoint. Architectural changes require a short ADR and corresponding tests/checks. Keep docs truthful: planned does not mean implemented.
