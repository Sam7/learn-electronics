# Workbench interaction design

A restrained 2D visual lab, centered on the circuit. Left or top: lesson objective, compact explanation, prediction input and hints. Center: reusable SVG workbench with breadboard, power supply and components. Right or bottom: instruments, run/reset, observations and actionable assessment feedback. On tablet stack panels and keep board zoomable; no hover-only actions.

E-007 implements the first editor slice: a versioned ten-column breadboard, named-hole parts and wires, select/rotate/delete/undo, physical X-ray, explicit reference and a real DC run panel. E-008 adds signed red/black voltage probes, an explicitly inserted ideal ammeter, and solver-derived component power comparison where the catalog has a documented rating. E-009 adds an ordered lesson renderer beside the board, a read-only fault circuit for prediction/diagnosis, and a separate editable transfer circuit whose open/closed behavior is checked with ngspice. The LED-shaped part uses the generic diode teaching model and does not simulate light. The complete Stage 1 sequence remains future work.

```
+----------------------------------------------------------+
| Stage 3 / lesson 4       progress       sandbox / reset  |
+----------------+-------------------------+---------------+
| Explain        | Parts palette           | Measurements  |
| Predict        | +---------------------+ | voltage       |
| Task           | | 2D breadboard       | | current       |
| Hint           | | wires, parts, probes| | power         |
|                | +---------------------+ | Run / assess  |
+----------------+-------------------------+---------------+
```

Shared interactions: tap a part then holes; drag when helpful; snap preview and actual pin occupancy; tap-to-connect wires; select/rotate/delete; route wires with simple bends; undo/redo; zoom/pan; select a node and highlight its connected holes; X-ray toggles physical connections. Red/black voltage probes observe actual solved node potentials without insertion. An ammeter must occupy a series break and has zero burden in this model; its red terminal defines positive current. Board layout describes actual split/continuous rails rather than assuming all boards share one layout. Footprints and pin labels map to electrical pin IDs; crossing wires aren't automatically connected. Keep wire colours pedagogical but electrically irrelevant.

Simulation is explicit run in prediction exercises, optionally live in sandbox. Do not reveal answers via animations, meter readouts or accessibility labels before prediction submission. Indicate stale results after edits; cancel or ignore stale worker replies using revision IDs. Distinguish conventional current vs electron flow and absolute/reference voltage vs voltage differences. Avoid using colour alone; include text and direction. Ideal wire-current ambiguity: only draw a unique computed branch or a clearly labelled illustrative path. Meter has mode, probes and units; voltmeter across nodes, ammeter inserted in series, resistance/continuity on unpowered circuits.

Component system: `Workbench` is implemented as one configurable editor. It reports actual solved voltage/current readings and model-specific rated, unrated or unavailable power outcomes. The MRS16 comparison is conditional at the datasheet's P70 rating and is not a thermal simulation. `PartPalette`, `PartInspector`, `InstrumentPanel`, `LessonStep` and `FeedbackPanel` remain proposed concepts. SVG part renderers should follow physical footprints, not lessons. A new lesson should reuse these shared surfaces. Look up the catalog first. A new component or interaction is justified only when an existing contract cannot represent the required capability without compromising its purpose.

Testing: actual touch and keyboard placement, visible focus, invalid snap, undo, route crossing, hidden answer gating, reset, rapid edits and stale result isolation. Browser screenshots or Playwright traces are evidence, not substitutes for electrical tests.
