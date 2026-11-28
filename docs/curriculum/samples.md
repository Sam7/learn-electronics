# Sample lesson designs — proposals, not shipped

These six contracts are design fixtures, not executable tests. Each requires a versioned lesson, starter board and model catalog, an independently specified expected result, and real ngspice verification before release. A working observation starter may pass by design; build/repair starters below must fail. Unless specified, readings are SI, signed at named terminals, tied to the immutable learner-board revision and accepted only when the run succeeds and the quantity is defined. Missing or ambiguous roles, failed/stale runs and undefined measurements never count as zero. Electrical limits and LED expectations remain provisional until the chosen model, its ratings and licensing are audited.

## 1. Hidden breadboard connections

**Objective and action:** Predict whether A4–E4, A4–F4 and A4–A5 connect before revealing the board's strips and centre gap. Join upper and lower terminal groups on a board with documented split rails. Misconception: adjacent holes or crossing wires conduct just because they look close.

- **Starter / negative:** No jumper fails. A4–E4, an unjoined wire crossing, or a jumper to the wrong split rail fails the required link.
- **Positive:** B4–G4 connects the groups. **Alternate:** E4–F4 also connects them when endpoints are legal and unoccupied.
- **Assertions:** Required groups share a net after the build; unrelated strips and split rail segments remain separate. Do not require coordinates. Any continuity demonstration uses an unpowered board and states its path scope.
- **Capability:** Board topology, legal placement, compiler nets, X-ray with text and keyboard equivalents. This is a topology check, not a simulated resistance reading.

## 2. Predict and verify current

**Objective and action:** Commit a prediction with units before each reveal. For ideal 6 V / 300 Ω, 6 V / 600 Ω and 3 V / 600 Ω closed loops, independently calculated currents are 20, 10 and 5 mA respectively. Insert an ammeter in a break and interpret its sign. Misconception: voltage alone fixes current or reversing the meter changes the circuit's conventional direction.

- **Starter / negative:** A missing connection fails the transfer build; open path, shorted source, wrong resistance or a prediction of 0.02 mA for the first case fails. A reversed meter is valid when interpreted with its orientation.
- **Positive:** Meet a 15.0 ± 0.1 mA target using an ideal 6 V source and 400 Ω. **Alternate:** 3 V and 200 Ω meets it if both are in the allowed palette. Their ideal resistor dissipations are 90 and 45 mW respectively; require suitable ratings.
- **Assertions:** Check a valid DC run, inserted meter loading, named terminal direction, converted units and actual power. Compare measured current to independent expectations; use the formula as explanation and oracle, never as a replacement solver.
- **Capability:** Real DC, signed branch current, current-meter insertion/loading, model ratings and prediction reveal control.

## 3. Design an LED indicator

**Objective and action:** Estimate a resistor for a 5 V source, then verify 8–12 mA forward current and model-specific operating limits. Misconception: an LED has a fixed forward voltage or an estimated resistor alone proves a safe circuit.

- **Provisional fixture model and independent values:** For a *design fixture only*, use ngspice's generic diode equation with `.model LEDGEN D(IS=1e-20 N=2 RS=2 BV=6 IBV=1u)` at 300 K, ideal 5 V source and 8–12 mA target. Solving `5 V = I·R + 2·Vt·ln(1 + I/IS) + I·RS` with `Vt=25.85 mV` gives approximately 9.470 mA at 300 Ω (positive), 8.629 mA at 330 Ω (alternate), 6.107 mA at 470 Ω (below target) and 27.499 mA at 100 Ω (above target). The 330 Ω case was observed in the E-002 browser probe; the other values are analytical calculations, not solver results. The provisional card has no manufacturer accuracy or device rating claim.
- **Starter / negative:** An open LED path fails. Reverse the LED, disconnect it, bypass the series resistor, directly short the source, or use the 470 Ω / 100 Ω out-of-window values: each fails. Resistor orientation is immaterial; reversing a nonpolar resistor must pass.
- **Positive:** LED anode-oriented with a series 300 Ω resistor. **Alternate:** The same 300 Ω resistor on the return side, or 330 Ω in either orientation, meets the provisional current window.
- **Assertions:** Require a valid run, signed current into the LED anode and stated current window. Component/source ratings must be asserted when a production model supplies verified ratings; no physical safety claim follows from this generic fixture. Do not assert optical brightness from electrical current without a calibrated optical model.
- **Capability:** Real DC, pinned diode model and provenance, named terminal voltage/current, model-specific tolerances and verified ratings before product release. Generic E-002 diode probe values validate only the provisional fixture, not a commercial LED.

## 4. Diagnose a dark LED

**Objective and action:** Predict a fault, measure the LED terminal voltage with a stated polarity, explain its sign, repair and rerun. The starter reverses a modeled LED at a source voltage within its documented reverse limits. A second fault variant has a missing connection across the board gap. Misconception: a dark LED means every voltage in the circuit is zero, or every dark LED is reversed.

- **Starter / negative:** Reversed starter, still-open repair, LED bypass and over-rated illuminated LED all fail. A floating pin is undefined, not zero.
- **Positive:** Flip the LED and retain a valid series resistor. **Alternate:** Rewire the branch with correct polarity and a safe resistor, or bridge the actual gap fault in its variant.
- **Assertions:** Require a valid, relevant terminal-voltage measurement and structured diagnosis consistent with its sign, then valid forward current within specified ratings after repair. Each variant has defined measurement terminals and its own expected fault.
- **Capability:** Vetted LED model, DC, voltage difference with terminal order, named roles, ratings and revision-bound observation.

## 5. Control an LED with a button

**Objective and action:** Predict released current, then build a momentary control and explain both states. Misconception: a switch in any part of a circuit necessarily controls the chosen LED, or off requires exactly zero signed current.

- **Starter / negative:** Missing switched connection fails the pressed scenario. A bypassed switch, permanently open circuit, reversed LED, invalid source short, missing/ambiguous role or unrelated decoy LED fails.
- **Positive:** Series resistor and low-side button control the identified LED. **Alternate:** A high-side button and either resistor order meet the same requirements.
- **Assertions:** On the same immutable board revision, run released and pressed scenarios independently. Released: `|I_LED| ≤ 0.1 mA`; pressed: `5 mA ≤ I_anode ≤ 15 mA`, subject to audited model limits. Verify ratings and valid source in both scenarios. Finite off leakage is allowed inside the bound. The [illustrative fixture](examples/button-led.json) declares these contracts without claiming a runtime schema.
- **Capability:** Validated LED/switch models, DC, explicit anode-current sign, semantic role binding with ambiguity errors, scenario cloning, revision tracking and ratings.

## 6. Charge and discharge an RC circuit

**Objective and action:** Predict, run and inspect a 0→5 V ideal step through 1 kΩ into 1000 µF initially at 0 V; then discharge from 5 V through the same equivalent resistance. Misconception: one time constant means fully charged, or only the final voltage determines the time constant.

- **Starter / negative:** Missing resistor-to-capacitor connection fails. Wrong initial condition, open path, wrong time constant or only a correct final value fails. Doubling C alone gives approximately 1.967 V at 1 s during charge, outside the original expectation.
- **Positive:** τ = 1 s: charge approximately 3.1606 V at 1 s and 4.9663 V at 5 s; discharge approximately 1.8394 V at 1 s. **Alternate:** 500 Ω and 2000 µF has the same ideal τ and passes the voltage trace when both values are allowed and ratings are satisfied.
- **Assertions:** Check explicit initial state and multiple interpolated samples with stated origin, timestep and tolerances. The 2.5 V charge crossing is approximately 0.6931 s; it is a plot marker unless a comparator is modeled. Analytical values assume ideal parts and must be checked against the real engine.
- **Capability:** Real transient, controlled stimulus, explicit initial conditions, validated time samples/interpolation, accessible plot or numeric table and ratings.

## Sources and limitations

Independent analytic expectations use Ohm's law and ideal RC equations; see [OpenStax Ohm's law](https://openstax.org/books/university-physics-volume-2/pages/9-4-ohms-law), [electrical measuring instruments](https://openstax.org/books/university-physics-volume-2/pages/10-4-electrical-measuring-instruments) and [RC circuits](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits). Use the selected device's data sheet and [ngspice manual](https://ngspice.sourceforge.io/docs/ngspice-manual.pdf) for model and rating verification; no manufacturer accuracy is asserted for the generic diode probe.
