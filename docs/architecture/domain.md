# Domain-driven design — initial hypothesis for E-003

Status: proposal, not a contract to blindly implement. Domain design must be reviewed against the real ngspice spike and curriculum stress test. Use example-driven modelling, not a proliferation of DDD pattern classes.

## Bounded contexts and ubiquitous language

Circuit context: **BoardLayout** describes physical holes and inherent conductive groups; **Board** or **CircuitBoard** is a learner-editable aggregate of placed parts and wires; **PartDefinition** defines pin layout, model ID, ratings and editable properties; **PlacedPart** is a distinct instance; **Terminal** is an electrical pin; **Hole** is a physical socket; **Wire** joins endpoints; **Net** is an equivalence class of electrically connected terminals; **Circuit** is the electrical snapshot stripped of physical geometry. **Ground/reference node** is the datum for potential, not magically the negative rail. **ModelRef** identifies an immutable SPICE definition/version. **Measurement** has value, unit, direction, reference and validity.

Learning context: **Stage**, **Lesson**, **Activity**, **Attempt**, **Scenario**, **Assertion**, **AssessmentResult**, **Progress**. Curriculum content and progress have different lifecycles. A lesson references a workspace fixture and stable roles (e.g. learner's output LED), not arbitrary screen coordinates. An attempt captures the learner's response and relevant board revisions; scenario evaluation must not mutate their board.

Application coordinates contexts: a simulation request, measurement, assessment and progress update. Infrastructure implements application ports. No ubiquitous event bus, aggregate repository for every entity, CQRS, generic service or persistence abstraction without an actual need.

## Candidate aggregate and value objects

`CircuitBoard` owns placement rules (valid holes, unique part IDs, allowed occupancy, physical pin geometry); methods express intent: `placePart`, `movePart`, `connect`, `disconnect`, `removePart`, `setResistance`, `setSwitchState`. Prefer discoverable methods and domain-shaped parameters over generic `update({ ... })`. Decide immutable command/reducer vs invariant-enforcing class through examples; do not use both redundant representations. Value objects for quantities, hole/pin/net IDs when they prevent real mistakes. Store quantities in SI units internally (V, A, Ω, F, W, s); format mA/kΩ/µF at UI boundary. Disallow NaN, Infinity, invalid model references and meaningless negative parameters at construction. Don't hide physical units in `number` arguments when ambiguous.

Illustrative ergonomics, not approved signatures:

```ts
const updated = board.placePart(resistor, { pin1: hole('A4'), pin2: hole('A8') });
const wired = updated.connect(hole('B4'), hole('positive-rail-4'));
const compiled = compileCircuit(wired.snapshot(), modelCatalog);
const result = await simulator.solve({ circuit: compiled, analysis: { kind: 'dc' } });
```

Avoid `BoardManager`, `CircuitUtils`, `executeAction(type, payload)` and `BaseComponent<T>` hierarchies that exist only to satisfy a pattern. A solver element model and SVG footprint renderer are independent aspects of the same part definition, not subclasses inheriting everything. Prefer discriminated unions + exhaustive switch for finite variation, composition for shared behavior. A class is appropriate when identity, lifecycle and protected invariant cohere; functions are appropriate for deterministic transforms. Keep constructors and methods intuitive; errors express domain vocabulary.

## Invariants and counterexamples

- A4–E4 electrically common; F4–J4 separate; crossing wires do not connect; split rails explicit. Union-find is a reasonable compiler, not a solver.
- A physical valid placement may be electrically invalid; allow learning mistakes. Physically impossible overlap policy must be explicit. Board cannot contain dangling references after removing a part; distinguish wires attached to holes from attached to a part pin.
- Open circuits, isolated nets and conflicting ideal sources are legitimate learner states. Return structured diagnostics and never fabricate readings. Reference selection deterministic; don't ground disconnected islands silently or mask missing return paths with arbitrary shunts.
- Switch open/closed has a documented electrical model (ideal or finite R); don't silently collapse current-sensing branches. Meter is a circuit element when measuring current or non-ideal loading; otherwise measurement is an observation. Ideal short current may be indeterminate.
- `Circuit` compilation must preserve mapping from part/pin to nets and branch quantities, including polarity; no coordinates in solver port. Stable IDs and explicit revision; no stale results accepted.
- Assess actual solved behaviour across scenarios. Model tolerance and comparison tolerances explicit. Unsupported or indeterminate readings do not pass. Hidden answer gating is separate from electrical truth.

## Design workshop E-003 output

Produce agreed glossary, context map, aggregate/invariant choices, public API examples from 6 use cases, state ownership, dependency rules, failure semantics, serialization and versioning, migration policy, and narrow first slice. Test design against voltage divider, reverse LED, open switch, shorted source, floating section, meter insertion, capacitor time state, alternate solution and a digital gate. Identify contradictions and decisions; independent reviewer must check whether proposed API is natural to use and whether a simpler design meets the same invariants. Create accepted ADRs only after review; no speculative production types before this work.
