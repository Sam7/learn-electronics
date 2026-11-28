# Simulation integration contract

**Status:** E-003 contract accepted; the initial E-006 DC operating-point slice is implemented and independently reviewed. ngspice is the sole electrical solver. The pinned `eecircuit-engine@1.9.0` package is used for local development and integration. Its production redistribution is not cleared; unresolved embedded model cards and LGPL compliance materials remain release gates. The generic diode is a teaching model, not a validated commercial LED. See the [E-002 evidence](../research/ngspice-wasm-spike.md) and [ADR-001](../decisions/001-ngspice.md).

## Implemented E-006 DC slice

`prepareOperatingPoint` validates the supplied model catalog and projects the physical circuit into a DC operating point with an explicit reference. The application exposes a typed `Simulator` port and `SimulationSession`; requests carry request ID, board revision and scenario. The adapter currently solves one operating point, returns all supported net voltages and element currents, and identifies ideal-switch currents as unavailable. E-007 wires these results into the interactive board editor. Selective observation, transient analysis, meters and assessment flow are not implemented.

The adapter uses a per-run title token to prove output freshness, checks operating-point plot kind and real data shape, then requires each expected vector exactly once with the expected type and a finite single value. It classifies wrapper-reported failures before reading vectors. Cancellation, startup/solve timeout or malformed/fatal output invalidates and terminates that worker generation. A subsequent run creates a fresh worker. `SimulationSession` rejects results after a newer request or explicit invalidation. One operation is allowed per worker; overlapping calls receive `busy` and may be retried. Solver details are not exposed as learner-facing text.

The production-built worker was exercised in Chromium 149 and Playwright WebKit 26.5 on Windows. CI installs Chromium and runs `npm run test:solver`. This evidence does not establish desktop Safari or iPadOS support. See the delivery [progress tracker](../delivery/progress.md) for review evidence and remaining limits.

## Result and measurement contract

The application owns a typed `Simulator` port accepting a prepared immutable circuit, request identity, board revision, scenario and cancellation. The adapter generates trusted netlists, manages worker lifecycle, validates results and maps supported quantities. UI receives application/domain results, not vendor data. The current API is operating-point only and returns all supported DC readings; transient, sweep, AC and requested-observation selection need their own contracts. No user- or lesson-supplied raw SPICE or unrestricted `.include` is accepted.

Voltage is `V(red) − V(black)`; current is positive into the named terminal; two-terminal absorbed power is voltage from terminal a to b times current into a. Quantities use SI units. Preserve physical part/terminal and net mappings, model revision and engine revision. A valid zero, unrequested observation, undefined reference, unsupported quantity, failed run and stale evidence are distinct states. See the domain's [board and measurement contract](domain.md) for physical topology, reference, switches and meter insertion.

E-002 observed an aborted run returning the prior RC vectors and plausible values on an unreferenced active island. E-006 tests a same-shape stale result and rejects it through the raw title token, diagnoses active floating islands before solve, and recovers by replacing failed workers. No silent grounding or convergence aid is treated as physical reference. Partial referenced solves and differential floating measurements need separate evidence.

## Models and independent checks

The current catalog validates revision, unique model identities, terminal order, finite allowed parameters, provenance and limitations. Initial models are ideal resistors, ideal voltage sources, an ideal switch and one generic diode. These initial entries make no physical component ratings claim. Thermal or failure warnings require documented ratings; SPICE alone does not predict every destructive condition.

The diode current is extracted through a zero-volt source oriented at the named anode. A 5 V source and two 1 kΩ series resistors give an independently calculated midpoint of 2.5 V, 2.5 mA through each in matching terminal order and 6.25 mW absorbed by each. Source current into its positive terminal is −2.5 mA. The real browser suite checks these values, a flipped resistor sign, diode forward/reverse behavior, open-switch voltage and unavailable switch current, floating and shorted-source preflight, raw same-shape stale output and recovery. Transient initial conditions, sample times, interpolation and reset must be verified before E-012 exposes time-series learning.

## Reliability and release evidence

Startup and solve deadlines are 15 seconds and 10 seconds in the adapter. A separate real-worker probe verifies the observed first-run singular hang and worker termination. Fake-worker tests cover missing/nonfinite vectors, fatal diagnostics, busy behavior, cancellation, late messages and recovery. Device startup, memory, transfer and performance remain unmeasured.

The tested wrapper embeds model cards whose redistribution rights are not yet resolved. Its package identifies an MIT wrapper, while the engine includes LGPL components. Exact corresponding native source, patches, toolchain and applicable notices/relinking materials still need release-owner verification. Local development is authorized. Before shipping, use the simplest path that meets obligations: retain the existing distribution with required compliance materials and only cleared model cards; remove cards with unresolved rights if necessary. Rebuild from source only if obligations or model exclusion require it. The E-002 report records the artifact inventory; this is not a legal clearance.
