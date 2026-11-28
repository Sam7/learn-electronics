import { Simulation } from 'eecircuit-engine';

const sim = new Simulation();
const start = performance.now();
await sim.start();
postMessage({ready:true, warmupMs:performance.now()-start, init:sim.getInitInfo(), isolation:self.crossOriginIsolated});
self.onmessage = async ({data}) => {
  const start = performance.now();
  try {
    sim.setNetList(data);
    const result = await sim.runSim();
    postMessage({result, error:sim.getError(), ms:performance.now()-start});
  } catch (e) {
    postMessage({thrown:String(e), error:sim.getError(), ms:performance.now()-start});
  }
};
