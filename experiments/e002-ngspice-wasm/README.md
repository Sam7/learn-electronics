# Disposable E-002 ngspice WASM experiment

This isolated package runs authored circuit fixtures through the exact ngspice WASM wrapper in a browser worker. It has its own lockfile and stays outside the product's source tree and build. Run the following from this directory with Node 22.12 or later:

```sh
npm ci
npx playwright install chromium webkit
npm run build
npm run probe -- chromium webkit
```

The probe requires at least one explicit browser (`chromium` and/or `webkit`), serves the built page on local port 41739, and prints JSON evidence for each selected browser. It checks known voltages and currents, transient timestamps and analytic RC voltages, failed and unreferenced cases, recovery and 50 repeated runs. Singular-matrix and parse diagnostics printed to standard error during negative fixtures are expected. Startup and warm timings are measurements for the machine running the command. Asset sizes are recorded separately in the decision report. Windows Playwright WebKit results do not establish iPad support.

Keep the built output local to the experiment. The vendor bundle embeds model cards with outstanding redistribution questions. The diode fixture is a generic teaching model for exercising the solver. See the [decision report](../../docs/research/ngspice-wasm-spike.md) for the product requirements and audit limits.
