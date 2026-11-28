# Domain design — E-003 proposal

**Status: proposed; independent review and human acceptance pending.** No APIs below are implemented. The design incorporates the [E-002 solver observations](../research/ngspice-wasm-spike.md) and [E-004 curriculum review](../curriculum/review.md). It preserves physically possible mistakes for teaching while requiring evidence before an electrical result can pass an assessment.

## Contexts and language

| Term | Owner and meaning |
|---|---|
| BoardLayout, Hole, ConductiveGroup | Circuit: a versioned physical layout defines sockets and inherent conductive groups, including split rails. Adjacency and color do not imply conductivity. |
| CircuitBoard, PlacedPart, Terminal, Jumper | Circuit: an immutable learner board owns placed identities, named terminal attachments, hole-to-hole jumpers and an optional reference hole. A terminal name persists through movement or rotation. |
| PartDefinitionRef, ModelRef | Circuit: versioned footprint and electrical-model identities. The catalog specifies parameter ranges, terminal order, ratings, assumptions and provenance; the adapter maps approved models to SPICE definitions and extraction rules. |
| BoardConnectivity, Net, CompiledCircuit | Circuit: connectivity groups inherent conductors and jumpers. A compiled circuit projects effective electrical connections for an analysis and maps holes, terminals and elements back to their physical identities. A reference is a potential datum, not an implicit connection. |
| Lesson, Activity, Attempt, Scenario, Assertion, Progress | Learning: authored tasks, learner responses, typed variations of a frozen submission, evidence requirements and completion against published lesson versions. |
| RunRequest, RunOutcome, SessionRevision | Application: compile/solve/assessment orchestration and result ownership. Adapter owns the worker, vendor translation and raw diagnostics. |

The UI owns interaction previews, wire bends and formatting, not physics or grading. The application owns undo history and request coordination. Curriculum supplies versioned data and fixtures, not bespoke solver calls. Keep the dependency directions in [overview](overview.md); no generic event bus or framework is needed.

## Board, topology and analysis

A single immutable `CircuitBoard` exposes named atomic edits and validates data at its construction boundary. Reject duplicate IDs or identical unordered jumper endpoints, unknown holes or definitions, incompatible pin placement, and occupied sockets. The first layout reserves a socket for one inserted terminal or jumper end; an ideal voltage observation can select an occupied hole without inserting a plug. A rejected edit leaves the old board intact. Allow redundant connections between distinct sockets on the same net: they are physically possible. Removing a part releases its sockets; hole-to-hole jumpers stay. Require finite SI parameters and valid model references.

For board connectivity, union only layout-defined conductive groups and complete jumper endpoints. Wire crossings do not join without a common endpoint. Generate deterministic net identifiers within a snapshot and mappings from holes and named terminals to nets, and elements to placed parts. Compare equivalent layouts by connectivity and observable behavior, not incidental net aliases or exact coordinates unless the lesson teaches socket connectivity. Empty holes and floating topology are valid board states.

Analysis preparation is separate from board topology. Select one explicit reference hole for the first slice; no reference may be inferred from a rail label or silently added to an island. For a documented ideal DC switch model, a closed contact may merge nets in the solve projection while its physical groups remain visible; an open contact adds no DC edge. A collapsed or omitted contact has no independently available switch branch current. Stage 1 can read the resistor current instead. Switch terminal voltage remains available when both node potentials are defined. Later finite-resistance models need explicit, verified semantics.

Check reference reachability through supported effective elements for the selected analysis. Initially withhold the whole run when an active component island is unreferenced, with targeted diagnostics; empty nets remain usable for X-ray. An open switched resistor loop can still have both sides of the contact referenced through its source and resistor. Do not treat ngspice convergence aids as physical references. Partial island solves and floating differential measurements require separate mathematical and integration evidence before exposure.

Catch supported direct ideal constraint errors: a nonzero ideal source shorted to itself, conflicting parallel sources, and redundant equal parallel sources where individual currents are indeterminate. Return structured diagnostics; leave more general singularity or convergence failures to the solver. Union-find establishes connectivity, not electrical values.

## Measurements and run ownership

Voltage is `V(red) − V(black)`; current is positive **into the named terminal**; absorbed two-terminal power is `(V(a) − V(b)) × I(into a)` for a consistent pair. Store values in SI (V, A, Ω, F, W, s), format at the UI boundary, and preserve terminal order and mapping. An ideal voltmeter observes two nodes. An ammeter is inserted into a break with specified loading and terminal orientation. A bypassed ideal meter or a meter across an ideal supply can cause an indeterminate or contradictory model. Continuity and resistance require a documented excitation or a scoped unpowered topology operation. Do not attribute a unique current to an ideal wire.

A run has typed success or failure; a successful run can identify a requested observation as unavailable with a reason. A numeric zero, unrequested observation, undefined reference, unsupported quantity, failed run and stale evidence are distinct. Retain model and engine revisions, analysis, request identity, scenario and session revision. The application accepts a result only if its request, scenario, active purpose and current session revision still match; undo and restoration create a new revision even when board contents match an earlier one.

E-002 observed an aborted solve returning the prior 511-point RC trace. A same-shape stale response was not tested; matching shape alone would not prove freshness. A new request ID stamped on returned vectors is insufficient. The adapter must classify fatal diagnostics and establish that raw data belongs to the current solve before mapping it; E-006 must test same-shape stale output and prove a reset or isolation strategy if the wrapper cannot supply that guarantee. Map only expected finite vectors with verified signs and shapes. For the reverse diode spike, the feed-oriented sense current maps to negative current into the anode; orient the sense source at the named terminal or transform sign with an explicit mapping. The raw device vector differed from loop current, so each extraction rule needs evidence.

## Learning and persistence

Bind each authored role to a fixture-defined part or explicit learner selection, validate kind, model capability and published anchor, and use those same IDs across independently cloned scenarios of the frozen submission. Missing, wrong-kind and ambiguous roles produce actionable feedback. A decoy cannot pass by automatic arbitrary target selection; a genuinely equivalent designated alternative passes when it meets the published constraints. Tagged assertions express taught topology, ranges with units and tolerance, signed or magnitude measurements, ratings, structured prediction or diagnosis. Unavailable evidence cannot pass; valid out-of-range values fail. Free prose remains a self-check. Hide all equivalent result cues, including accessible labels, until prediction is committed. The button lesson evaluates released magnitude and pressed signed anode current on the same frozen board revision.

The proposed seven-activity first stage uses an editable switched resistor loop, prediction, signed voltage, simulator current readout, board translation, diagnosis and transfer; see the [map](../curriculum/map.md). Current-meter insertion is taught before it is assessed as a measurement. A stage gate requires committed prediction, evidence-backed diagnosis and transferred build across its specified scenarios.

Persist validated, versioned plain data: layout and part/model references, IDs, terminal attachments, typed values, jumpers and reference choice; save lesson revision, responses and completion separately. Rebuild connectivity on load. Do not persist engine output, worker identity or active requests. Migrate supported versions explicitly; preserve/export unsupported or unresolved saves for recovery, rather than silently substituting models or clearing progress. Do not persist a partial stage pass if scenario evaluation is invalidated.

## Proposed call sites

These examples indicate intent, not finalized signatures. Each edit and preparation returns a discriminated `ok` result; rejection identifies the invalid input and the prior immutable board remains available. Solve returns a typed success or failure outcome. The call site must narrow each result before reading its value. A class or encapsulated immutable records plus pure functions are both viable; choose the simpler representation that protects construction and edits through tests.

```ts
const placed = board.placePart(resistor, { a: 'A4', b: 'A8' });
if (!placed.ok) return { kind: 'rejected', error: placed.error };
const wired = placed.value.connect('B4', 'supply-positive-4');
if (!wired.ok) return { kind: 'rejected', error: wired.error };
const referenced = wired.value.setReference('return-4');
if (!referenced.ok) return { kind: 'rejected', error: referenced.error };
const switched = referenced.value.setSwitchState(buttonId, 'closed');
if (!switched.ok) return { kind: 'rejected', error: switched.error };

const snapshot = switched.value.snapshot();
inspectConnectivity(snapshot).sameNet('A4', 'E4');
const prepared = prepareCircuit(snapshot, catalog, { kind: 'operatingPoint' });
if (!prepared.ok) return { kind: 'rejected', error: prepared.error };
const outcome = await simulator.solve(requestFor(prepared.value), signal);
if (outcome.status !== 'succeeded') return outcome;
const reading = voltageBetween(outcome, { red: 'A4', black: 'A8' });
await assessAttempt({ attempt, submission: session.captureBoard(), selectedRoles: { control: buttonId, indicator: ledId } });
```

## Counterexamples to review

| Case | Required behavior |
|---|---|
| Equal 5 V / 1 kΩ divider, either resistor flipped | Midpoint 2.5 V; current into supply positive is −2.5 mA. Flipping a named resistor reverses its terminal current sign, while its absorbed power and assessment outcome remain unchanged. |
| Open switched resistor loop | Near-zero resistor current with supply voltage still available across the opening when both sides have reference paths; closing changes electrical projection, not physical X-ray groups. |
| Separate active floating source and load | Board remains editable; targeted diagnostic and no initial whole-run values even when ngspice returns plausible potentials. |
| Old same-shape vectors after failed operating point; late response after edit/undo | Adapter rejects unproven raw freshness; application independently rejects mismatched request or revision. |
| Source short, conflicting or equal parallel ideal sources | Invalid or indeterminate constraint diagnostic; no fabricated finite branch current. |
| Ammeter bypass or across supply | Honor its modeled insertion and loading; report unsupported/indeterminate or contradictory setup rather than invent current. |
| High-side or low-side button with a designated LED | Accept either if both scenarios and rating criteria pass; bypass, wrong role, open active state, stale/undefined evidence fail. |
| RC alternate and digital gate | Later transient work pins initial conditions and time origin, checks multiple samples and permits equivalent RC pairs. Logic uses solved voltage ranges under load and all input rows; settled DC alone cannot prove retention or edge behavior. |

The initial slice is board connectivity and preparation with explicit reference and diagnostics, followed by a verified DC solver adapter. A topology-only draft plus analysis preparation supports diagnostics without exposing unverified numbers. Reference-based partial solving would permit more experiments but requires additional semantics and evidence; it is deferred. These choices require independent review and acceptance before feature implementation.
