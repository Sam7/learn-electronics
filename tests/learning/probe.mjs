import { preview } from 'vite';
import { chromium, webkit } from 'playwright';
const names = process.argv.slice(2);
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
          window.delayLearningResponse = false;
          window.delayedLearningResponses = 0;
          window.Worker = class extends NativeWorker {
            set onmessage(callback) {
              super.onmessage = callback && (event => {
                if (window.delayLearningResponse && event.data?.result) { window.delayedLearningResponses++; setTimeout(() => callback(event), 1200); }
                else callback(event);
              });
            }
          };
        });
        const activate = locator => touch ? locator.tap() : locator.press('Enter');
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
        await activate(page.getByRole('button', {name:'Choose reference'}));
        await activate(page.getByRole('button', {name:/^Hole N2,/}));
        await activate(page.getByRole('button', {name:'Run simulation'}));
        await page.getByText('Simulator current: resistor-1: 0 mA').waitFor();
        await activate(page.getByRole('button', {name:'Start Observe a closed loop'}));
        await page.getByText('Observe the current in this closed circuit.').waitFor();
        if (!(await page.locator('[data-part="supply"]').isVisible())) throw Error('Observation fixture missing');
        await activate(page.getByRole('button', {name:'Observe the circuit'}));
        await page.getByText('The simulated current is 5 mA.').waitFor({timeout:30000});
        await page.getByText('Observe a closed loop complete.').waitFor();
        await activate(page.getByRole('button', {name:'Start Investigate a switch'}));
        await page.getByRole('region', {name:'Breadboard'}).waitFor();
        if (!(await page.locator('[data-part="switch-1"]').isVisible())) throw Error('Fault circuit missing before prediction');
        if (await page.getByRole('button', {name:'Run simulation'}).count()) throw Error('Run is available before prediction');
        if (await page.getByText(/Simulator current:|Resistor current into|Diagnose/i).count()) throw Error('Answer visible before prediction');
        await activate(page.getByRole('button', {name:'Show hint'}));
        await page.getByText(/Trace all connections/).waitFor();
        await page.getByLabel('It falls to zero').check();
        await activate(page.getByRole('button', {name:'Commit answer'}));
        await activate(page.getByRole('button', {name:'Observe both switch states'}));
        await page.getByText(/open 5 mA; closed 5 mA/).waitFor({timeout:30000});
        await page.getByLabel('A connection bypasses the switch').check();
        await activate(page.getByRole('button', {name:'Commit answer'}));
        await activate(page.getByRole('button', {name:'Delete wire D1–D5'}));
        await activate(page.getByRole('button', {name:'Check repair'}));
        await page.getByText(/requirements are not yet met/).waitFor({timeout:30000});
        await activate(page.getByRole('button', {name:'Restart activity'}));
        await page.getByLabel('It stays about the same').check();
        await activate(page.getByRole('button', {name:'Commit answer'}));
        await activate(page.getByRole('button', {name:'Observe both switch states'}));
        await page.getByText(/open 5 mA; closed 5 mA/).waitFor({timeout:30000});
        await page.getByLabel('A connection bypasses the switch').check();
        await activate(page.getByRole('button', {name:'Commit answer'}));
        await activate(page.getByRole('button', {name:'Check repair'}));
        await page.getByText(/requirements are not yet met/).waitFor({timeout:30000});
        await activate(page.getByRole('button', {name:'Delete wire D1–D5'}));
        await page.evaluate(() => { window.delayLearningResponse = true; });
        await activate(page.getByRole('button', {name:'Check repair'}));
        await page.waitForFunction(() => window.delayedLearningResponses > 0);
        await activate(page.getByRole('button', {name:'Undo'}));
        await page.waitForTimeout(1500);
        if (await page.getByText('Investigate a switch complete.').count()) throw Error('Stale assessment completed after undo');
        await page.evaluate(() => { window.delayLearningResponse = false; });
        await activate(page.getByRole('button', {name:'Delete wire D1–D5'}));
        await activate(page.getByRole('button', {name:/Resistor \(resistor-1\)/}));
        await activate(page.getByRole('button', {name:'Rotate selected'}));
        await activate(page.getByRole('button', {name:'Check repair'}));
        await page.getByText('Repair passed. Complete the different transfer circuit.').waitFor({timeout:30000});
        if (await page.getByText('Investigate a switch complete.').count()) throw Error('Repair passed the stage without transfer');
        await activate(page.getByRole('button', {name:'Check transfer'}));
        await page.getByText(/requirements are not yet met/).waitFor({timeout:30000});
        await activate(page.getByRole('button', {name:'Wire',exact:true}));
        await activate(page.getByRole('button', {name:/^Hole D8,/}));
        await activate(page.getByRole('button', {name:/^Hole G8,/}));
        await activate(page.getByRole('button', {name:/Resistor \(resistor-1\)/}));
        await activate(page.getByRole('button', {name:'Rotate selected'}));
        await activate(page.getByRole('button', {name:'Check transfer'}));
        await page.getByText('Investigate a switch complete.').waitFor({timeout:30000});
        const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('electronics-steps-progress-v1')));
        if (!saved.stages?.some(stage => stage.id === 'switch-repair-stage' && stage.version === 1)) throw Error('Stage completion missing');
        await page.reload();
        await activate(page.getByRole('button', {name:'Start Investigate a switch'}));
        await page.getByText('Investigate a switch complete.').waitFor();
        await context.close();
      }
      console.log(`${name} ${browser.version()}: keyboard and touch learning rehearsal passed`);
    } finally { await browser.close(); }
  }
} finally { await server.close(); }
