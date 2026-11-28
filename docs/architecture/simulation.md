# Simulation integration specification — proposed

## Decision

ngspice via EEcircuit Engine (WASM) is the only planned solver. Verify the wrapper through E-002. If it fails, investigate another ngspice WASM build or fix the adapter; do not substitute an approximate custom solver without explicit user approval. Use real model parameters and document simplifications. Ideal resistors/voltage sources are meaningful teaching models, not a separate physics engine.

## Port and result requirements

Application owns a small `Simulator` interface: given immutable electrical `Circuit`, model catalogue revision, analysis specification and cancellation/revision metadata, return typed success/partial/failure. Adapter handles netlist encoding, engine init, worker lifetime and parsing. Do not expose raw EEcircuit response shapes to UI. Analysis variants initially DC operating point, then DC sweep and transient; AC later. Define voltage reference, current sign convention (positive into named terminal), power sign and units. Results: node potentials, requested device terminal/branch currents, power, time series when supported, structured diagnostics, model IDs/version, engine version, request/revision. Distinguish unmeasured, undefined, nonconverged, stale and valid zero. Avoid optional fields that ambiguously mean zero. Only expose measurements the adapter can actually extract. Ground node `0` in SPICE is required; net aliases stable and sanitized.

Example netlist (first line title is significant):

```spice
Voltage divider reference
V1 supply 0 DC 5
R1 supply midpoint 1000
R2 midpoint 0 1000
.op
.end
```

Expected midpoint 2.5 V, R1/R2 current 2.5 mA with matching orientation, each resistor 6.25 mW. Confirm branch current extraction rather than assuming ngspice automatically saves all resistor currents; probe via supported `.save`/device vectors or sense source where appropriate. Source current sign may be negative under passive sign convention. For transient reset/initial conditions define repeatability and discontinuities explicitly; no animation values used as physics.

## Model catalogue

Each part definition records stable ID, physical pins, terminal order, editable parameter ranges, nominal ratings, model file or parameter source, model revision, license/provenance, and known limitations. Initial ideal source or documented internal resistance, resistor, switch, actual LED diode model; later capacitor ESR/leakage if pedagogically relevant, 1N4148, BJT/MOSFET, op amp, timer. Manufacturer models may carry redistribution restrictions; review before bundling. Generic models labelled generic, do not claim manufacturer accuracy. Thermal and failure behaviour separate from electrical calculation; warnings based on documented ratings, no claim that SPICE predicts every destructive condition.

## Reliability and diagnostics

Use worker and explicit latest-wins execution; one owned engine session or serialized queue until concurrency verified. Bound analysis sizes, timesteps, memory and wall time based on spike measurements. On non-convergence or contradictory sources return understandable diagnostics; isolate valid subcircuits only where mathematically justified and tested. Do not inject silent gmin or imaginary grounds to make failures pass; document engine defaults. No free-form SPICE text from users/lessons in MVP; generate from typed components, validated IDs and finite SI values. Avoid raw `.include` or file commands; models trusted and vetted.

E-002 must test install, API, WASM assets, workers, browser startup and repeat runs, build output, Safari/iPad or explicit untested status, error cases, data extraction, license and bundle sizes. Set performance budgets based on evidence, not arbitrary numbers. Record actual timings and environment. A target for typical DC runs is responsive interaction (e.g. p95 < 100ms after init, subject to measurement); keep UI responsive even when slower. No claim of simulator functionality before evidence.
