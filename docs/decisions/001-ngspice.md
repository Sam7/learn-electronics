# ADR-001 — Use ngspice from the beginning

Status: accepted product direction (2026-11-28); EEcircuit integration unverified locally.

Context: advanced curriculum requires nonlinear devices, transient analysis and model accuracy. We considered a native TypeScript MNA solver, a hybrid pair, embedding Falstad and ngspice WASM.

Decision: use ngspice as sole electrical calculation engine via EEcircuit if feasibility is confirmed. Own the physical-to-electrical compiler, adapter contract, diagnostics, UI and assessment. No parallel simplified electrical solver. Use explicit ideal or documented real component models as appropriate to the lesson.

Consequences: WASM lifecycle, model provenance, worker compatibility and extraction require early testing; no divergence between simple and advanced engines. If the wrapper is inadequate, investigate alternatives using ngspice; escalate any proposed physics-engine change. See [research](../research/simulators.md) and [spike](../delivery/backlog.md).
