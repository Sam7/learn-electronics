# ADR-001 — Use ngspice from the beginning

Status: accepted product direction (2026-11-28); E-002 spike verified feasibility, production artifact selection and licensing remain pending.

Context: advanced curriculum requires nonlinear devices, transient analysis and model accuracy. We considered a native TypeScript MNA solver, a hybrid pair, embedding Falstad and ngspice WASM.

Decision: use ngspice as sole electrical calculation engine via EEcircuit if feasibility is confirmed. Own the physical-to-electrical compiler, adapter contract, diagnostics, UI and assessment. No parallel simplified electrical solver. Use explicit ideal or documented real component models as appropriate to the lesson.

Consequences: the [E-002 spike](../research/ngspice-wasm-spike.md) used a pinned EEcircuit ngspice 45.2 worker in Chromium and Windows WebKit and exposed stale output after failed solves and unreferenced island values. Desktop Safari/iPadOS and production distribution remain unverified. E-006 must establish freshness, references, extraction, model provenance and licensing for its exact artifact or prove an appropriately licensed model-free ngspice build. If the wrapper is inadequate, investigate alternatives using ngspice; escalate any proposed physics-engine change. See [simulation proposal](../architecture/simulation.md).
