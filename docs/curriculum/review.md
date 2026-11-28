# E-004 — Curriculum stress test and review rubric

The revised [map](map.md) and [six samples](samples.md) integrate an educator, electrical engineer and beginner/accessibility audit. They remain proposed until independently reviewed and product decisions are accepted. E-010 validates the first stage with usability evidence before large-scale authoring. The first stage merges abstract electricity and breadboard introductions into a switched circuit; detailed current-meter insertion moves before assessed current measurement, power follows voltage/current, truth tables begin with the inverter, and timing/initialization precede memory. No mains work is introduced.

## Gate rubric

A stage gate requires all three: (1) a prediction committed before reveal with correct structured interpretation; (2) a diagnosis supported by a relevant, valid measurement or trace; and (3) a transferred build or repair satisfying every stated scenario. Retry and hints should guide reasoning. Free-text explanation is a self-check unless there is a defensible deterministic rubric; never claim automated conceptual understanding from a keyword. Gates accept equivalent physical layouts and valid alternate designs, not exact hole locations.

Evaluate each lesson or stage on prerequisite vocabulary and skills, one clear objective, correct model assumptions and units, meaningful action, feedback, accessible operation and results, feasible time, capability dependencies, and independent numerical evidence. Gate cases must include intended solution, alternate solution, unsolved starter, plausible wrong solution, invalid/undefined result, and isolated scenarios on the same board revision. Observation starters may intentionally work, but a build/repair starter must fail. Test prediction visibility before reveal, including accessible labels. Stage 1 transfer changes board layout and tests both open and closed states without requiring an LED.

## Misconceptions and teaching response

- Voltage is a difference between two specified points; an open branch may have voltage across the opening. Distinguish a valid zero from an undefined floating voltage or failed simulation.
- Conventional current is the positive-charge direction; electrons in metal move in the opposite direction. Respect instrument and terminal sign.
- Current depends on the full circuit; an ammeter is inserted in a break with its loading explained. Resistance/continuity mode uses a de-energized circuit and in-circuit parallel paths can affect readings.
- Resistor power is energy per time. Explain units and ratings before requiring component selection.
- LED polarity and nonlinear forward voltage matter; a dark LED does not identify a unique fault. Model-specific limits and leakage must be verified.
- A loaded divider changes; nearby holes and wire crossings do not establish a net. Show actual split rails and schematic-to-board transfer.
- One RC time constant is not full charge. Initial conditions and stimulus timing affect the trace.
- MOSFET threshold is specified under test conditions and is not guaranteed full enhancement. Logic high/low must meet stated input and output limits under load; undefined is not a valid bit. Latch behavior requires initialized timing evidence.

## Evidence and release gates

Each stage's prerequisites, parts, analysis, gate and estimated duration are in the map. The sample fixtures document misconceptions, positive/alternate/negative cases and capability needs; they have not been executed as curriculum. Independently solve analytic values, then verify actual results against the chosen ngspice build and audited component models. Reject stale or failed results, ambiguous roles, absent quantities and floating references rather than assigning zero. E-002 probes reported successful divider/diode/RC operation in desktop browser engines, stale prior vectors after failure and suspicious floating-island voltages; their generic diode is not a validated LED and distribution licensing remains open. Track these limitations through E-003 and E-006.

Before release, validate the simulator modes, physical model ratings and references, signs, units, tolerances, and accessible keyboard/touch/screen-reader paths for each shipped stage. Reviewers should inspect actual starter and alternate fixture results, not only author claims. Keep the selected seven-lesson first stage and revised stage plan subject to the backlog's curriculum decision and real-user feedback; actual model-dependent values and timelines remain unresolved.
