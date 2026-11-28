import { preview } from 'vite';
import { chromium, webkit } from 'playwright';
const names = process.argv.slice(2);
if (!names.length || names.some(name => !['chromium','webkit'].includes(name))) throw Error('Select chromium and/or webkit');
const server = await preview({ configFile:'tests/solver/vite.config.mjs', preview:{ host:'127.0.0.1', port:0 } });
try {
  for (const name of names) {
    const browser = await { chromium, webkit }[name].launch();
    try {
      const page = await browser.newPage();
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`);
      await page.waitForFunction(() => typeof window.solverIntegration === 'function');
      const result = await page.evaluate(() => window.solverIntegration());
      console.log(JSON.stringify({ browser:name, version:browser.version(), result }));
    } finally { await browser.close(); }
  }
} finally { await new Promise(resolve => server.httpServer.close(resolve)); }
