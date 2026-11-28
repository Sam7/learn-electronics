import { preview } from 'vite';
import { chromium, webkit } from 'playwright';
const names = process.argv.slice(2);
if (!names.length || names.some(name => !['chromium', 'webkit'].includes(name))) throw Error('Select chromium and/or webkit');
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
try {
  for (const name of names) {
    const browser = await { chromium, webkit }[name].launch();
    try {
      for (const touch of [false, true]) {
        const context = await browser.newContext(touch ? { viewport: { width: 390, height: 1024 }, hasTouch: true, isMobile: true } : {});
        const page = await context.newPage();
        await page.addInitScript(() => {
          const NativeWorker = window.Worker;
          window.delaySolverResponse = false;
          window.delayedSolverResponses = 0;
          window.Worker = class extends NativeWorker {
            set onmessage(callback) {
              super.onmessage = callback && ((event) => {
                if (window.delaySolverResponse && event.data?.result) {
                  window.delayedSolverResponses++;
                  setTimeout(() => callback(event), 1200);
                } else callback(event);
              });
            }
          };
        });
        const activate = async locator => touch ? locator.tap() : locator.press('Enter');
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
        await page.getByText('positive: A1').waitFor();
        await page.getByText('negative: A3').waitFor();
        await page.getByRole('button', { name: /Hole A1.*battery-1.*positive/i }).waitFor();
        for (const coord of ['P', 'A', 'J', 'N', '1', '10']) if (!await page.locator(`[data-coordinate="${coord}"]`).count()) throw Error('Missing coordinate ' + coord);
        const size = await page.getByRole('button', { name: /^Hole A1,/ }).boundingBox();
        if (!size || size.width < 44 || size.height < 44) throw Error('Hole target is too small');
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByRole('status').getByText(/choose a reference/i).waitFor();
        await activate(page.getByRole('button', { name: 'Choose reference' }));
        await activate(page.getByRole('button', { name: /^Hole N2,/i }));
        await page.getByRole('button', { name: /^Hole N2,.*reference/i }).waitFor();
        if (await page.getByText(/Simulator current:/).count()) throw Error('Reading appeared before Run');
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText('Simulator current: resistor-1: 0 mA').waitFor();
        await page.getByText('resistor-1: unrated').waitFor();
        await page.getByText('Simulator current: battery-1: 0 mA').waitFor();
        await page.getByText('Simulator current: switch-1: unavailable (ideal switch)').waitFor();
        await activate(page.getByRole('button', { name: 'Close switch' }));
        if (await page.getByText(/Simulator current:/).count()) throw Error('Stale reading after switch edit');
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText('Simulator current: resistor-1: 5 mA').waitFor();
        await page.getByText('Simulator current: battery-1: -5 mA').waitFor();
        await activate(page.getByRole('button', { name: 'Undo' }));
        if (await page.getByText(/Simulator current:/).count()) throw Error('Stale reading after undo');
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText('Simulator current: resistor-1: 0 mA').waitFor();
        await page.evaluate(() => { window.delaySolverResponse = true; });
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.waitForFunction(() => window.delayedSolverResponses > 0);
        await activate(page.getByRole('button', { name: 'Close switch' }));
        if (await page.getByText(/Simulator current:/).count()) throw Error('Reading remained after pending edit');
        await page.waitForTimeout(1500);
        if (await page.getByText(/Simulator current:/).count()) throw Error('Late worker result leaked');
        await page.evaluate(() => { window.delaySolverResponse = false; });
        await activate(page.getByRole('button', { name: 'Undo' }));
        await activate(page.getByRole('button', { name: 'LED (generic diode model)' }));
        await activate(page.getByRole('button', { name: /^Hole A7,/i }));
        await activate(page.getByRole('button', { name: /^Hole A9,/i }));
        const diode = page.locator('[data-part^=diode-]');
        const before = JSON.parse(await diode.getAttribute('data-terminals'));
        await activate(page.getByRole('button', { name: 'Rotate selected' }));
        const after = JSON.parse(await diode.getAttribute('data-terminals'));
        if (before.anode !== after.cathode || before.cathode !== after.anode) throw Error('Rotation lost named terminal order');
        await page.getByText('anode: A9').waitFor();
        await page.getByText('cathode: A7').waitFor();
        await page.getByRole('button', { name: /Hole A9.*diode.*anode/i }).waitFor();
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        if (await diode.count()) throw Error('Diode was not deleted');
        await activate(page.getByRole('button', { name: 'Show X-ray' }));
        await page.getByText(/split rails and centre trench/i).waitFor();
        for (const group of ['A1,B1,C1,D1,E1', 'F1,G1,H1,I1,J1', 'N1,N2,N3,N4,N5', 'N6,N7,N8,N9,N10']) {
          if (await page.locator('[data-conductive-group]').evaluateAll((lines, wanted) => lines.some(line => line.getAttribute('data-conductive-group') === wanted), group) !== true) throw Error('Missing physical group ' + group);
        }
        await activate(page.getByRole('button', { name: 'Resistor', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole A1,/i }));
        await activate(page.getByRole('button', { name: /^Hole A2,/i }));
        await page.getByRole('status').getByText(/socket already/i).waitFor();
        await activate(page.getByRole('button', { name: 'Wire', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole A8,/i }));
        await activate(page.getByRole('button', { name: /^Hole A10,/i }));
        await activate(page.getByRole('button', { name: /Delete wire A8.A10/ }));
        if (await page.getByRole('button', { name: /Delete wire A8.A10/ }).count()) throw Error('Wire was not deleted');
        await activate(page.getByRole('button', { name: /Resistor \(resistor-1\)/ }));
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        await activate(page.getByRole('button', { name: 'Resistor', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole B5,/i }));
        await activate(page.getByRole('button', { name: /^Hole B3,/i }));
        await activate(page.getByRole('button', { name: 'Close switch' }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/Simulator current: resistor-[2-9][0-9]*: 5 mA/).waitFor();
        // Exercise measurements on a fresh starter board against the real worker.
        await page.reload();
        await activate(page.getByRole('button', { name: 'Choose reference' }));
        await activate(page.getByRole('button', { name: /^Hole N2,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText('Simulator current: resistor-1: 0 mA').waitFor();
        await activate(page.getByRole('button', { name: 'Voltage probes' }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await page.getByText('Voltage probes: red C1, black C5: 5 V').waitFor();
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await page.getByText('Voltage probes: red C5, black C1: -5 V').waitFor();
        await activate(page.getByRole('button', { name: /^Hole A9,/i }));
        await activate(page.getByRole('button', { name: /^Hole B9,/i }));
        await page.getByText('Voltage probes: red A9, black B9: unavailable (probe net not solved)').waitFor();
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await activate(page.getByRole('button', { name: 'Close switch' }));
        await page.getByText('Voltage probes: red C5, black C1: run simulation to measure').waitFor();
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText('Voltage probes: red C5, black C1: 0 V').waitFor();
        await activate(page.getByRole('button', { name: /Switch \(switch-1\)/ }));
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        await activate(page.getByRole('button', { name: 'Ammeter (ideal)' }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/Ammeter current: ammeter-\d+: 5 mA/).waitFor();
        await activate(page.getByRole('button', { name: 'Rotate selected' }));
        if (await page.getByText(/Ammeter current:/).count()) throw Error('Stale meter reading after rotation');
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/Ammeter current: ammeter-\d+: -5 mA/).waitFor();
        await activate(page.getByRole('button', { name: 'Wire', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole E1,/i }));
        await activate(page.getByRole('button', { name: /^Hole E5,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByRole('status').getByText(/indeterminate.*insert the ammeter in series/i).waitFor();
        await activate(page.getByRole('button', { name: /Delete wire E1.E5/ }));
        await activate(page.getByRole('button', { name: /Ammeter \(ideal\) \(ammeter-/ }));
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        await activate(page.getByRole('button', { name: 'Ammeter (ideal)' }));
        await activate(page.getByRole('button', { name: /^Hole E1,/i }));
        await activate(page.getByRole('button', { name: /^Hole E3,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByRole('status').getByText(/parallel ideal sources.*use voltage mode across a supply/i).waitFor();
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        await activate(page.getByRole('button', { name: /Resistor \(resistor-1\)/ }));
        await activate(page.getByRole('button', { name: 'Delete selected' }));
        await activate(page.getByRole('button', { name: '51.1 Ω rated resistor', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole B5,/i }));
        await activate(page.getByRole('button', { name: /^Hole B3,/i }));
        await activate(page.getByRole('button', { name: 'Wire', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/0\.48924 W, above 0\.4 W \(P70/).waitFor();
        await activate(page.getByRole('button', { name: /Delete wire C1.C5/ }));
        await activate(page.getByRole('button', { name: '51.1 Ω rated resistor', exact: true }));
        await activate(page.getByRole('button', { name: /^Hole C1,/i }));
        await activate(page.getByRole('button', { name: /^Hole C5,/i }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/0\.12231 W, within 0\.4 W \(P70/).first().waitFor();
        if (await page.getByText(/0\.12231 W, within 0\.4 W \(P70/).count() !== 2) throw Error('Expected both series resistors within rating');
        await activate(page.getByRole('button', { name: 'Rotate selected' }));
        await activate(page.getByRole('button', { name: 'Run simulation' }));
        await page.getByText(/0\.12231 W, within 0\.4 W \(P70/).first().waitFor();
        if (await page.getByText(/0\.12231 W, within 0\.4 W \(P70/).count() !== 2) throw Error('Resistor reversal changed power');
        await context.close();
      }
      console.log(`${name} ${browser.version()}: keyboard and touch workbench passed`);
    } finally { await browser.close(); }
  }
} finally { await new Promise(resolve => server.httpServer.close(resolve)); }



