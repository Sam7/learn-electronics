# Simulator research and technical assessment

Research baseline: 28 November 2026. Public documentation reviewed; no local compilation or benchmark performed. The initial discussion considered a custom MNA solver and a hybrid approach. User subsequently chose the more accurate, off-the-shelf ngspice path, superseding the hybrid recommendation.

| Candidate | Technology / licensing indicated by project | Fit and decision |
|---|---|---|
| [EEcircuit Engine](https://github.com/eelab-dev/EEcircuit-engine), [npm](https://www.npmjs.com/package/eecircuit-engine) | TypeScript wrapper, ngspice WASM; MIT wrapper | First candidate for actual solver. Verify pinned version, APIs, worker and result vectors. |
| [ngspice](https://ngspice.sourceforge.io/) | mature SPICE engine, predominantly BSD with exceptions | Sole physics engine; underlying licenses and model licenses must be checked individually. |
| [Breadboard Lab](https://github.com/trickl/breadboard-lab) | TS/Vite educational board, MIT per repository | Study physical connectivity, diagnostics and visualization. Do not inherit its solver or whole app. |
| [Falstad CircuitJS1](https://github.com/pfalstad/circuitjs1) | Java/GWT browser circuit simulator; GPL | Excellent current/voltage visualization reference, not dependency. |
| [Wokwi Elements](https://github.com/wokwi/wokwi-elements) | Web Components, MIT per repository | Optional artwork; not open-source physics solver. Native SVG may be simpler for initial dozen parts. |
| [PhET CCK](https://github.com/phetsims/circuit-construction-kit-common) | Educational framework, GPL-3.0 common repository | Pedagogy and interaction inspiration; no dependency. |
| [Concord Breadboard](https://github.com/concord-consortium/breadboard) | older JS project, archived | Historical educational instruments and interaction reference. |
| [Spicey](https://github.com/tscircuit/spicey) | JS SPICE implementation | Alternative research only, not chosen; avoid creating another simulator compatibility burden. |
| [tscircuit](https://github.com/tscircuit/tscircuit) | electronics design tooling | Different focus; not necessary for learning workbench. |

## Why SPICE matters

SPICE models circuit behavior by solving network equations and nonlinear device models. It supports DC operating point, sweep, transient and frequency analysis. A custom linear solver can calculate arbitrary resistor networks, but realistic diodes, transistor operating regions, nonlinear convergence, state integration and frequency response are progressively difficult. Accuracy comes from the model and assumptions as well as the engine. A real SPICE solver does not automatically know an LED's optical brightness or thermal damage threshold.

The EEcircuit documented usage is to instantiate `Simulation`, start it, set a netlist and call `runSim`. Treat these as research, not guaranteed integration code; pin and verify exports and async API in E-002. A netlist describes components and terminals, not visual layout. For example:

```
Voltage divider
V1 supply 0 DC 5
R1 supply output 1000
R2 output 0 1000
.op
.end
```

Expected output 2.5 V, current magnitude 2.5 mA. Obtain actual node voltages and requested branch currents through the adapter. Validate sign and scaling against independent analytical results.

## Alternatives and effort

A purpose-built breadboard compiler and UI is small compared with a simulator: union-find for nets, SVG for display, declarative exercises. We own those. Reusing a complete simulator constrains pedagogy and licensing; building a complete physics engine wastes work. The old native/hybrid estimate (roughly 35–70 developer-days for a complete 105-lesson application) was architectural judgement, not a quote or measured result. With a single solver, the actual effort depends most on workbench interaction, reliable adapter diagnostics, device models and curriculum quality. Re-estimate after E-002/E-003/E-004 and the first vertical slice. No current performance or license audit claims.
