# Sample lesson designs — proposals, not shipped

## S02: Hidden breadboard connections

Objective: infer whether two holes are connected without confusing physical closeness with conductivity. Show A4–E4 as a group, center gap separating F4–J4, and a board with its actual split rails. Prediction: A4 to E4? A4 to F4? A4 to A5? Ask before X-ray. Reveal hidden connections; let learner measure continuity with unpowered board. Task: join upper and lower group using one jumper; alternate endpoints in equivalent groups accepted. Gate: trace an unfamiliar column and rail. Incorrect response feedback: "Look at the metal strip under the holes, not the distance between them."

## S03: Predict current before running

Fixture: ideal 6 V source with 300 Ω resistor in a closed loop. Explanation: I = V/R, 1 A = 1000 mA. Commit prediction in mA; run ngspice DC; show 20 mA, signed direction and comparison tolerance ±0.1 mA. Change resistance to 600 Ω at same voltage; predict 10 mA. Change to 3 V at 600 Ω; predict 5 mA. Challenge: create a new circuit for 15 mA using available resistor/source values; use independent solved current and ratings to validate. Test alternatives and incorrect unit conversions. Do not implement answer by a bespoke formula instead of simulator; formula is explanation and independent test oracle.

## S04: Make the LED shine safely

Fixture: 5 V source, identified red LED model, choice of resistors. Goal: forward current 8–12 mA, within actual LED and resistor ratings. Learner predicts suitable resistor using forward-voltage approximation as initial design, then uses ngspice to verify. Exact current depends on selected diode model; 330 Ω may be a reasonable starting hypothesis but must be verified, not hardcoded as sole correct answer. Compare brightness after modifying resistance; model brightness qualitative unless calibrated. Invalid: reversed LED, missing resistor with overcurrent, disconnected path. Alternative: resistor before or after LED. Hints: check polarity → inspect voltage/current → use resistor selection estimate. Don't reveal fault immediately in debug mode.

## S06: Debug a dark LED

Provide circuit with reversed LED and working source. Learner first predicts a fault, then uses meter across LED and source, identifies terminal polarity, reverses part and reruns. Require measured diagnostic and repaired behaviour, not just a click on an answer. With chosen actual model, leakage may not be exactly zero; use model-specific off threshold. Another version has a missing connection across breadboard gap. Never conflate no current with no voltage.

## S07: Control an LED with a button

Button released: LED current magnitude below 0.1 mA. Pressed: forward current 5–15 mA. Across both: no invalid short, power within ratings. Multiple placements and resistor orders allowed. Use scenario cloning (never mutate learner board). Example declarative sample is in [fixture](examples/button-led.json); symbolic component roles and starter state need a real schema and model before executable assessment.

## S08: Capacitor charge and discharge

Ideal RC with 5 V step, R=1 kΩ, C=1000 µF, initially 0 V. Predict time constant 1 s; at 1 s voltage ~3.16 V, at 5 s ~4.97 V. Run transient and inspect chart; double C then R separately. Discharge from 5 V after controlled switching; after 1 s at original RC ~1.84 V. Analytical expectations assume ideal source/resistor/capacitor and explicit initial conditions. Test actual transient interpolation and tolerance. Advanced extension: show effects of leakage/ESR only once models validated.

## Stage gate example: series and parallel

Predict effect of opening one branch on another. Repair starter circuit where LEDs share an inappropriate series path. Independently build two separately switched LED branches with individual resistors, test all four switch states, ensure both on currents remain in specified tolerance relative to one-on cases, and within ratings. Give one delayed hint if needed. Pass requires all scenarios; don't require specific hole locations. A real source with nonzero resistance may cause slight interaction; define source model and tolerances.
