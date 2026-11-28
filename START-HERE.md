# First prompt for OpenCode

Use the repository root as the working directory. Paste:

> Read AGENTS.md and the linked documentation map, architecture overview, backlog and progress. You are the lead engineer for Electronics Steps. Work in task order; do not implement the full product or bulk-generate lessons. Begin with E-001: bootstrap the repository, install and lock dependencies, verify the scaffold and guardrails, verify which OpenCode config syntax/models this installation actually supports, and record the results. Independently review the task with @reviewer. Then report the evidence and stop. If installation or agent availability blocks verification, record it rather than claiming success. Keep the progress tracker current. For later tasks E-002 (ngspice proof) and E-004 (curriculum stress test), followed by E-003 (domain design), use fresh appropriately scoped specialist agents, consolidate findings, and review each task. Do not write production simulator code until those decisions are reviewed. Use test-first, architectural integrity, meaningful small changes, and a bounded repair loop. The agreed physics engine is ngspice, not a homemade substitute.

## Subsequent prompts

- `Continue with the next unblocked task in docs/delivery/backlog.md. Follow AGENTS.md, execute and independently review it, record the evidence, then stop.`
- `Review the proposed domain design in the context of E-002 findings and curriculum requirements. Do not implement production code. Identify counterexamples and API usability issues; propose the simplest coherent revision.`
- `Review the curriculum as an electronics teacher, an electrical engineer and a beginner. Check prerequisites, misconceptions, assessment validity and simulator capabilities. Do not expand scope merely to increase lesson count.`
