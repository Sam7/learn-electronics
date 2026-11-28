# ADR-002 — Single React/TypeScript application, native SVG workbench

Status: accepted initial direction. Exact domain contracts pending E-003.

Decision: Vite, React, TypeScript, native SVG, browser Pointer Events and reusable workbench. Use one modular application with explicit dependency rules and a composition root. Add state tooling or shadcn/Tailwind only when the first real slice demonstrates need. Static deployment and local progress initially.

Alternatives: Canvas, 3D, full simulator fork, premature monorepo. SVG enables targeted highlighting, accessibility and testability for small boards. Canvas can be reconsidered if profiling shows real performance problems. Avoid dependencies to solve hypothetical problems. No framework in the domain.
