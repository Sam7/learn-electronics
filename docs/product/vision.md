# Product brief

## Goal

Teach electronics through carefully staged experiments in a real browser-side circuit simulation environment. A learner should be able to transfer the knowledge to a physical breadboard using ordinary low-voltage components and eventually understand digital computation. The app is a course with a laboratory, not a CAD package with tutorials.

Audience assumption: curious beginner with no electronics background, comfortable reading simple English and gradually learning basic algebra. Desktop and tablet first; mobile should permit reading, predictions and usable constrained experiments. No account or cloud backend required in the first release.

## Learning loop

Explain one idea → predict an outcome before measuring → manipulate or build → run/observe → measure → explain → modify/debug → transfer. Assess demonstrated behaviour and conceptual understanding. Accept alternate circuits where appropriate, rather than requiring exact coordinates. Scaffold early, fade help later. Each stage gate requires conceptual prediction, practical diagnosis and independent application. Allow retries and useful feedback, with no punitive lockouts.

## Scope and sequencing

MVP: first complete stage plus early DC path; battery, resistor, wire, switch/pushbutton, LED, breadboard, probes and multimeter. Voltage/current/power with verified results, X-ray mode, undo, starter circuits, hints, progress, stage gates, free experimentation. Add potentiometer, diode, capacitor, transient charts, transistor and logic models only after the first vertical slice. Longer term: amplifiers, oscillators, digital memory and CPU concepts. A 105-lesson proposal is a planning hypothesis, not a quota.

Non-goals: 3D, PCB layout, mains voltage, RF engineering, microcontroller emulation, collaboration, accounts, grading with an external LLM, or a custom physics engine. No actual component damage simulation claim until modelled and validated. A simulation does not certify real-world electrical safety.

## Success criteria

- A first-time learner completes one meaningful experiment without external instructions.
- A valid alternate circuit passes; a plausible faulty circuit fails with a useful explanation.
- Calculations use ngspice and documented model versions; no guessed electrical values.
- An incorrect/incomplete board is editable and produces intelligible diagnostics, not a crash.
- New ordinary lessons are data, fixtures and assertions, not bespoke pages.
- The same workspace supports desktop and touch controls; accessible non-colour alternatives to visual cues.
- Learner can export/reset local progress; save/resume without a server.

Decisions about exact curriculum breadth, persistence and UI palette can be revised after discovery. Do not optimize prematurely for commercial scale.
