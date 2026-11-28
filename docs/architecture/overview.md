# Architecture overview — E-003 proposal

Start as one Vite/React/TypeScript application with feature modules, not a monorepo or microservices. Domain-first, dependency direction inward. Static hosting; no backend. The domain workshop proposes the boundaries and flow below; independent review and human acceptance are pending. No production domain or simulator is implemented.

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

Proposed flow: immutable physical board snapshot → inspect inherent and jumper connectivity → prepare an analysis-specific electrical projection with explicit reference → application simulation port → adapter encodes SPICE → worker executes ngspice → adapter establishes fresh, valid output and normalizes results → application correlates request, scenario and session revision → assessment and UI. Curriculum supplies task and assertions, never engine calls. Model catalog identifies component revision; persistent formats use versioned data and do not serialize executable class methods. The [domain proposal](domain.md) separates physical topology from the solve projection and describes floating and invalid circuit diagnostics; [simulation](simulation.md) defines evidence required before results are exposed.

`docs/architecture/catalog.md` lists actual reusable modules and planned candidates separately. New reusable public APIs must be recorded with owner, example, and entrypoint. Architectural changes require a short ADR and corresponding tests/checks. Keep docs truthful: planned does not mean implemented.
