import { Simulation } from 'eecircuit-engine';

const simulation = new Simulation();
await simulation.start();
self.postMessage({ ready: true });
self.onmessage = async (event: MessageEvent<string>) => {
  try {
    simulation.setNetList(event.data);
    const result = await simulation.runSim();
    self.postMessage({ result, error: simulation.getError() });
  } catch (error) { self.postMessage({ thrown: String(error), error: simulation.getError() }); }
};
