import { preview } from 'vite';
import { chromium, webkit } from 'playwright';

const divider = (volts) => `Divider operating point
V1 supply 0 DC ${volts}
R1 supply midpoint 1000
R2 midpoint 0 1000
.save v(supply) v(midpoint) i(v1) @r1[i] @r2[i]
.op
.end
`;
const selectedBrowsers = process.argv.slice(2);
if (selectedBrowsers.length === 0 || selectedBrowsers.some(name => !['chromium', 'webkit'].includes(name))) {
  throw new Error('Select at least one supported browser: chromium and/or webkit');
}

const led = (reverse) => `Generic teaching diode (not a specific manufacturer LED)
V1 supply 0 5
R1 supply before 330
Vprobe before led 0
D1 ${reverse ? '0 led' : 'led 0'} GENERIC_RED
.model GENERIC_RED D(IS=1e-20 N=2 RS=2 BV=6 IBV=1e-6)
.save v(led) i(v1) i(vprobe) @d1[id]
.op
.end
`;
const rc = `RC charging with stated zero initial voltage
V1 supply 0 5
R1 supply output 1000
C1 output 0 1000u IC=0
.save v(output) i(v1)
.tran 0.01 5 0 0.01 uic
.end
`;
const invalid = `Contradictory voltage sources
V1 a 0 5
V2 a 0 3
R1 a 0 1000
.op
.end
`;
const floating = `Partly floating circuit
V1 supply 0 5
R1 supply 0 1000
V2 left right 2
R2 left right 1000
.op
.end
`;
const invalidModel = `Unbound diode model
V1 supply 0 5
D1 supply 0 MISSING
.op
.end
`;
const server = await preview({preview:{port:41739, strictPort:true,host:'127.0.0.1'}});
try {
  for (const browserName of process.argv.slice(2)) {
    const browser = await {chromium,webkit}[browserName].launch();
    try {
      const page = await browser.newPage();
      page.on('console',(msg) => msg.type()==='error' && console.error('page console error:',msg.text()));
      page.on('pageerror',console.error);
      await page.goto('http://127.0.0.1:41739/');
      await page.waitForFunction(() => !!window.makeSolver);
      const evidence = await page.evaluate(async (fixtures) => {
        let timer;
        const within = (promise) => Promise.race([promise,new Promise((_, reject) => {
          timer = setTimeout(() => reject(Error('worker timed out')), 10000);
        })]).finally(() => clearTimeout(timer));
        const solver = await within(window.makeSolver());
        const cases = [];
        let previousResult;
        for (const [name, fixture] of Object.entries(fixtures)) {
          const row = await within(solver.run(fixture));
          const {result, ...rest} = row;
          const repeatedPreviousVectors = name === 'invalid'
            ? JSON.stringify(result?.data) === JSON.stringify(previousResult?.data)
            : undefined;
          const time = result?.data.find((entry) => entry.name === 'time')?.values;
          const i1 = time?.findIndex((t) => t >= 1);
          const vectors = result?.data.map(({name,type,values}) => ({
            name,type,first:values[0],last:values.at(-1),
            at1: i1 > 0 ? values[i1-1] + (1-time[i1-1])/(time[i1]-time[i1-1])*(values[i1]-values[i1-1]) : undefined,
          }));
          cases.push({name,...rest, points:result?.numPoints,vectors,repeatedPreviousVectors});
          previousResult = result;
        }
        const near = (actual, expected, tolerance) => {
          if (!Number.isFinite(actual) || Math.abs(actual-expected)>tolerance) throw Error(`${actual} outside ${expected} ± ${tolerance}`);
        };
        const [dc,forward,reverse,transient,conflict,island,badModel,recovery] = cases;
        const vector = (row,name,type) => {
          const found = row.vectors?.find(v => v.name===name && v.type===type);
          if (!found) throw Error(`${row.name}: missing ${name} (${type})`);
          return found;
        };
        for (const row of [dc,forward,reverse,transient,recovery]) {
          if (row.error.length) throw Error(`${row.name}: ${JSON.stringify(row.error)}`);
        }
        near(vector(dc,'v(midpoint)','voltage').first,2.5,1e-9);
        near(vector(dc,'i(@r1[i])','current').first,0.0025,1e-10);
        near(vector(dc,'i(@r2[i])','current').first,0.0025,1e-10);
        near(vector(dc,'i(v1)','current').first,-0.0025,1e-10);
        for (const row of [forward,reverse]) {
          const branch = vector(row,'i(vprobe)','current').first;
          near(branch,(5-vector(row,'v(led)','voltage').first)/330,1e-10);
          near(branch,-vector(row,'i(v1)','current').first,1e-10);
        }
        near(vector(forward,'i(vprobe)','current').first,0.0086,0.0006);
        near(vector(reverse,'i(vprobe)','current').first,0,1e-9);
        near(vector(transient,'time','time').last,5,1e-9);
        near(vector(transient,'v(output)','voltage').at1,5*(1-Math.exp(-1)),0.001);
        near(vector(transient,'v(output)','voltage').last,5*(1-Math.exp(-5)),0.001);
        if (!conflict.error.some(e => /run simulation\(s\) aborted/.test(e))) throw Error('ideal source conflict left undiagnosed');
        if (!conflict.repeatedPreviousVectors || conflict.points !== transient.points) throw Error('pinned wrapper stale trace behavior changed');
        if (!island.error.some(e => /singular matrix/.test(e))) throw Error('floating island left undiagnosed');
        near(vector(island,'v(left)','voltage').first-vector(island,'v(right)','voltage').first,2,1e-8);
        if (!badModel.error.some(e => /circuit not parsed/.test(e))) throw Error('missing model left undiagnosed');
        if (badModel.vectors?.length !== 0) throw Error('missing model unexpectedly returned vectors');
        near(vector(recovery,'v(midpoint)','voltage').first,4,1e-9);
        near(vector(recovery,'i(v1)','current').first,-0.004,1e-10);
        const warm = [];
        for (let i=0;i<50;i++) {
          const start = performance.now();
          const row = await within(solver.run(fixtures.divider));
          const midpoint = row.result?.data.find(entry => entry.name==='v(midpoint)')?.values[0];
          if (row.error.length || midpoint !== 2.5) throw Error('repeat DC failed: '+JSON.stringify(row));
          warm.push(performance.now()-start);
        }
        warm.sort((a,b) => a-b);
        solver.close();
        return {init:solver.init, startupMs:solver.startupMs,warmupMs:solver.warmupMs, isolation:solver.isolation,cases, runs:warm.length,p50:warm[24],p95:warm[47],max:warm.at(-1)};
      }, {divider:divider(5), ledForward:led(false),ledReverse:led(true),rc,invalid,floating,invalidModel,recovered:divider(8)});
      console.log(JSON.stringify({browser:browserName,version:browser.version(),...evidence},null,2));
    } finally { await browser.close(); }
  }
} finally { await new Promise((resolve) => server.httpServer.close(resolve)); }
