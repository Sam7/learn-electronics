# ADR-002 — Single React/TypeScript application, native SVG workbench

Status: accepted initial frontend direction. The E-003 board and solve boundary is proposed, pending independent review and human acceptance.

Decision: Vite, React, TypeScript, native SVG, browser Pointer Events and reusable workbench. Use one modular application with explicit dependency rules and a composition root. Add state tooling or shadcn/Tailwind only when the first real slice demonstrates need. Static deployment and local progress initially.

Alternatives: Canvas, 3D, full simulator fork, premature monorepo. SVG enables targeted highlighting, accessibility and testability for small boards. Canvas can be reconsidered if profiling shows real performance problems. Avoid dependencies to solve hypothetical problems. No framework in the domain.

E-003 proposes an immutable physical board, a separate analysis-specific electrical projection, explicit reference and structured diagnostics. The UI renders and edits state; the application owns session revisions and run correlation. An alternative single compile-or-throw path loses useful physical topology and teaching diagnostics. See [domain proposal](../architecture/domain.md); no implementation or acceptance is implied.
