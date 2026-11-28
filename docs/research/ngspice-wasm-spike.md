# E-002: ngspice WASM spike

**Decision.** Use exact `eecircuit-engine@1.9.0` for the disposable feasibility spike. A browser worker can run DC operating points and transient analysis through ngspice with useful signed measurements. Base the E-003 contracts on the observed reference and failure semantics below. Before including this artifact in the production build at E-006, complete its redistribution and source provenance review or prove a redistributable, model-free ngspice WASM build against the same cases.

## Reproduction and provenance

The isolated [experiment](../../experiments/e002-ngspice-wasm/README.md) uses `index.html` and `main.js` to create a dedicated module worker, `solver.js` to own one EEcircuit `Simulation`, `vite.config.mjs` to emit an ES module worker, and `probe.mjs` to serve the built page and assert browser results. The worker awaits `start()`, then receives one netlist at a time and calls `setNetList()` and `runSim()`. It records `getError()` alongside each returned result. These netlists are spike fixtures.

Commands run from `experiments/e002-ngspice-wasm/` with the exact dependency pins in its separate lockfile:

```powershell
npm ci --no-audit --no-fund
npm run build
node probe.mjs chromium webkit
```

The install, production build of the experiment and two browser probe runs exited successfully. Chromium was already in the Playwright cache, and WebKit was installed during the spike. The probe drove the Vite preview output over local HTTP. The experiment depends on Vite 7.3.8 and Playwright 1.61.1.

- Registry package: `eecircuit-engine@1.9.0`, npm `gitHead` `424c21eb9f9bb91e72c1befe2d7fc2f09641316c`. Tarball integrity: `sha512-qmCR+2/sz8nkaCsXL2ZebBua7sff//Zu2zAQqQ+qkkXLcFjxfpbY1TNRax284UFq6hhi9q2y1E/VxIRhOHWXVA==`. [npm package](https://www.npmjs.com/package/eecircuit-engine/v/1.9.0)
- Runtime startup banner: ngspice **45.2**, compiled with KLU. The published source build script uses Emscripten Asyncify, enables memory growth and targets `web,worker`. It disables XSPICE and OSDI and selects toolchain and engine versions dynamically. The package integrity identifies the tested binary artifact. Exact build inputs were not reproduced or independently attested. [Build script at npm gitHead](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/Docker/run.sh) · [ngspice 45.2 release](https://sourceforge.net/projects/ngspice/files/ng-spice-rework/old-releases/45.2/)

## Measured electrical behavior

Node potentials are in volts relative to SPICE node `0`, currents in amperes and transient times in seconds. The wrapper labels vectors `voltage`, `current` and `time`. Read vectors by name and type. For voltage sources a positive branch current enters the first netlist terminal. A source supplying a circuit therefore normally has negative current at its positive terminal.

| Case | Fixture and independent check | Observed result |
|---|---|---|
| DC divider | `V1 supply 0 DC 5`, `R1 supply midpoint 1000`, `R2 midpoint 0 1000`, `.op`. Save node voltages, `i(v1)`, `@r1[i]` and `@r2[i]`. Ohm's law gives 2.5 V at the midpoint and 2.5 mA in the loop. | `v(supply)` = 5 V, `v(midpoint)` = 2.5 V, `i(v1)` = −2.5 mA. `i(@r1[i])` and `i(@r2[i])` each = +2.5 mA in the stated resistor terminal order. |
| LED operating point | 5 V across 330 Ω in series with a 0 V sense source and diode. The generic diode card is `.model GENERIC_RED D(IS=1e-20 N=2 RS=2 BV=6 IBV=1e-6)`. The sense source’s first terminal faces the resistor. Reverse the diode for a second run. The check compares sense current with the resistor drop divided by 330 Ω and with `-i(v1)`, expects forward current near 8.6 mA and bounds reverse magnitude below 1 nA. | Forward diode voltage 2.153630 V and `i(vprobe)` = +8.625365 mA. `i(@d1[id])` = +8.626418 mA, about 1.05 µA higher than loop current. With the diode reversed, the feed node was near 5 V, sense current was +5.00 pA and `i(@d1[id])` = −5.00 pA with the diode's anode-to-cathode direction. |
| RC transient | `V1 supply 0 5`, `R1 supply output 1000`, `C1 output 0 1000u IC=0`, `.tran 0.01 5 0 0.01 uic`. Time constant is 1 s. Check `5(1 - exp(-t))` at 1 s and 5 s within 1 mV. | 511 samples, first at 0.0001 s and last at 5 s. Interpolated `v(output)` = 3.160614 V at 1 s and sampled 4.966312 V at 5 s. `i(v1)` starts at about −4.9995 mA and approaches zero as charge accumulates. |

The diode is a spike-authored generic model of junction behavior and has no manufacturer calibration, optical model or rating evidence. The reverse leakage value is specific to the tested card and solver settings. The sense current establishes loop current for this topology. A generic device vector such as `@d1[id]` needs model-specific verification before it can represent a terminal current.

## Measured failure and recovery behavior

| Fixture | Result | Contract implication |
|---|---|---|
| Two ideal sources fix the same referenced node at 5 V and 3 V. Run immediately after the RC case. | Singular matrix, failed operating point and analysis-abort messages in `getError()`. The returned result still contained the previous RC trace, including all 511 points. | A resolved promise and non-empty data can accompany a failed run. Classify the failure before examining or exposing values. Check result shape against the requested analysis and requested vectors as a second layer. |
| A normal referenced 5 V and 1 kΩ branch alongside a disconnected island containing a 2 V source and 1 kΩ load. | Singularity warnings and attempted convergence recovery. A fallback returned about 2.002000 V and 0.002000 V at the floating nodes. | The source constrains their 2 V difference. Their absolute potentials lack a declared reference. Detect the island before solving and mark unreferenced measurements undefined. Only expose partial results for independently justified referenced portions. |
| Diode refers to an undefined model. | `getError()` included `Error: circuit not parsed.` and the returned vector list was empty with `numPoints === 1`. | Validate data arrays and their lengths. A nonzero count is insufficient evidence of a successful analysis. |
| An 8 V divider after all of the above, then 50 repetitions of the original 5 V divider. | 4 V and ±4 mA in the recovery run, followed by 50 correct midpoint results per browser in the same worker without reported errors. | Serialize access to one warm worker. Track which worker and request own a result. Startup failure, timeouts, cancellation, and longer-run memory retention remain separate tests. |

## Measured runtime and assets

Windows build 26200, Intel Core i7-13800H, Node v24.22.0, npm 11.19.1. Startup runs from worker creation to the ready message. Engine init measures `Simulation.start()` within the already-loaded worker. Warm round trips include posting the netlist and receiving the translated worker response. These are measurements from one asserted local run per browser.

| Browser | Worker ready | Engine init | 50 warmed DC round trips p50 / p95 |
|---|---:|---:|---:|
| Chromium 149.0.7827.55 | 1,512 ms | 710 ms | 1.3 / 1.9 ms |
| Playwright WebKit 26.5 on Windows | 1,164 ms | 216 ms | 15 / 16 ms |

Both ran without cross-origin isolation. WebKit's page timing resolution was coarser, so small cross-browser timing differences are ambiguous. The measured experiment build took 1.41 s. Its page entry JavaScript was 1.13 kB, and its worker asset was 20,185,460 bytes with inlined WASM and models. Offline compression of the same worker asset produced 5,663,658 gzip bytes and 3,737,064 Brotli bytes. Actual server compression, cold-network transfer, peak memory, concurrent load and performance on mobile hardware remain unmeasured.

**Device status.** Playwright WebKit on Windows passed the worker cases. Desktop Safari and actual iPadOS Safari are untested. Verify both on the target deployment before claiming browser support. For the product, load the worker when the learner needs simulation and measure startup on the intended host and device before setting a startup budget.

## Redistribution findings

**Product distribution: NO-GO for the tested artifact pending release-owner clearance.** A follow-up inspection verified the registry tarball's SHA-512 against the lockfile. Its 18 entries include the wrapper's MIT license, but no separate component licenses, corresponding native source or relinking materials. The built 20,185,460-byte worker contains the inlined WASM and the model families below, including cards unused by a circuit. The following is an evidence inventory, not a legal determination. [Registry tarball](https://registry.npmjs.org/eecircuit-engine/-/eecircuit-engine-1.9.0.tgz) · [Wrapper license](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/LICENSE) · [Model loader](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/simulationLink.ts)

| Embedded cards | Source evidence and outstanding work |
|---|---|
| FreePDK45 | NCSU's source carries an Apache-2.0 header and describes customized ASU 45 nm PTM cards. Verify the precise card revision and collect applicable attribution, license text, change notices and any upstream NOTICE. [Pinned source](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/models/freepdk/freePDK.ts) · [NCSU FreePDK45](https://eda.ncsu.edu/freepdk/freepdk45/) |
| PDK15 | Its embedded string has a separate NCSU three-clause BSD notice and identifies ASU 14 nm PTM-MG HP dated 2012-06-01, adapted for HSPICE and then for the wrapper. Verify provenance and redistribution terms for the inherited ASU card. NCSU separately licenses its design-rule kit under CC BY-NC-SA; this inspection found the model card, not evidence that the design-rule kit ships. [Pinned source](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/models/freepdk/freePDK.ts) · [NCSU FreePDK15](https://eda.ncsu.edu/freepdk15/) |
| SkyWater and GF180 | The inspected source carries Apache-2.0 notices from the respective PDK authors. Trace adaptations to exact upstream revisions and collect applicable notices and license texts if retained. [SkyWater source](https://github.com/eelab-dev/EEcircuit-engine/tree/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/models/skywater) · [GF180 source](https://github.com/eelab-dev/EEcircuit-engine/tree/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/models/gf180) |
| PTM, PTM-LP and PTM-HP | Wrapper source credits ASU PTM and research publications. A redistribution grant for the exact embedded versions was not established. [Pinned PTM source](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/models/ptm.ts) · [PTM project downloads](https://mec.umn.edu/ptm) |
| CMOS90 | Comparison with UC Berkeley's official BSIM4 4.8.1 benchmark NMOS and PMOS cards found, after whitespace normalization and N1/P1 to N90/P90 renaming, one omitted PMOS `VERSION = 4.81` line. The upstream cards state benchmarking use. Berkeley's separate agreement addresses conditional redistribution of BSIM software and documentation; its application to these adapted cards remains unverified. [Pinned cards](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/src/circuits.ts) · [Official benchmark archive](https://www.bsim.berkeley.edu/BSIM4/BSIM4_4.8.1_20170215.tar.gz) · [Berkeley agreement](https://www.bsim.berkeley.edu/agreement-for-bsim-use/) |

The ngspice 45.2 mirror tag resolves to `724dc77b9153dc75eaec474b1f7a44f1fcf5f362`. Its `COPYING` identifies modified BSD for the core, MIT-style terms for Sparse, LGPLv2 for vendored KLU and LGPLv2 or later for numparam. The runtime banner reports KLU. The tagged build links numparam even with KLU disabled, so disabling KLU alone does not remove that component. The wrapper recipe selects Emscripten dynamically; its Dockerfile uses `ubuntu:latest` and the recipe applies ngspice patches. The tarball hash and banner identify the tested artifact and its reported engine version, but its exact corresponding native source, patches and toolchain were not established. [ngspice `COPYING`](https://github.com/danchitnis/ngspice-sf-mirror/blob/724dc77b9153dc75eaec474b1f7a44f1fcf5f362/COPYING) · [Native link inputs](https://github.com/danchitnis/ngspice-sf-mirror/blob/724dc77b9153dc75eaec474b1f7a44f1fcf5f362/src/Makefile.am) · [KLU provenance](https://github.com/danchitnis/ngspice-sf-mirror/blob/724dc77b9153dc75eaec474b1f7a44f1fcf5f362/src/maths/KLU/SuiteSparse.org) · [Wrapper recipe](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/Docker/run.sh) · [Wrapper Dockerfile](https://github.com/eelab-dev/EEcircuit-engine/blob/424c21eb9f9bb91e72c1befe2d7fc2f09641316c/Docker/Dockerfile)

Keep the spike separate from the application and exclude its built worker from the product. A practical E-006 path is to produce a reproducible ngspice WASM build without the wrapper's model imports and preload writes, pinning the native revision, toolchain, base image and patches. This has not yet been built or tested. For whichever exact artifact is proposed for release, record actual link inputs and hashes, provide applicable notices and license texts, and have the release owner verify provenance, corresponding source and a working rebuild/relink mechanism under applicable terms. Rerun the browser contract against that artifact. Review each product component model's provenance and ratings separately.

## Requirements for E-006

1. Keep ngspice behind the typed application simulator port. The worker adapter generates netlists from validated circuit values and trusted model definitions. Preserve model revision, engine revision, analysis, request ID and circuit revision in results.
2. Keep one in-flight solver operation per worker, with a deadline around startup and execution. Drop stale responses after new revisions. Terminate the worker on timeout or cancellation if an operation is active, then verify a fresh worker can serve the next request.
3. Compile stable net names and explicit references. Reject contradictory ideal constraints and unreferenced measurements with specific diagnostics where possible. Do not turn a solver convergence aid into a valid absolute reference.
4. Map saved vectors by name and type, require finite values and check expected shapes and counts. Send structured failures on parse, convergence or abort diagnostics, including the stale-trace case. Represent missing, undefined and valid zero distinctly. Verify terminal orientation and independently check loop current and power where the model supports it.
5. Add production browser integration tests with the exact distributable solver. Cover divider, diode, invalid and floating circuits, failure as the first run, repeat and recovery, deadline and cancellation. Keep the RC case as a solver capability check and validate the application transient contract when E-012 introduces it. Keep Safari and iPadOS claims tied to direct verification. Retain raw diagnostic evidence in tests or developer logs, and render circuit-specific messages through the application contract.
