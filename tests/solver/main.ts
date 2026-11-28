import { createNgspiceAdapter } from '../../src/adapters';
import { CircuitBoard, compileCircuit, operatingPointCatalog, prepareOperatingPoint } from '../../src/domain/circuit';
import type { BoardLayout, PartDefinition, Result } from '../../src/domain/circuit';

const value = <T>(result: Result<T>): T => { if (!result.ok) throw Error(result.error.message); return result.value; };
const layout: BoardLayout = { id: 'integration', version: 1, holes: ['a','b','c','d','e','f','g','h','i','j','k','l'], conductiveGroups: [['a','b','c'],['d','e','f'],['g','h','i'],['j','k','l']] };
const definitions: PartDefinition[] = [
  { id: 'source', version: 1, model: { id: 'ideal-vdc', version: 1 }, terminals: ['positive','negative'], parameters: { voltageVolts: { min: -24, max: 24 } } },
  { id: 'resistor', version: 1, model: { id: 'ideal-r', version: 1 }, terminals: ['a','b'], parameters: { resistanceOhms: { min: 1, max: 1e9 } } },
  { id: 'diode', version: 1, model: { id: 'generic-diode', version: 1 }, terminals: ['anode','cathode'], parameters: {} },
  { id: 'switch', version: 1, model: { id: 'ideal-switch', version: 1 }, terminals: ['a','b'], parameters: { closed: { min: 0, max: 1 } } },
];
const part = (id: string, definition: string, terminals: Record<string,string>, parameters: Record<string,number>) => ({ id, definition: { id: definition, version: 1 }, terminals, parameters });
function board(reverse = false, diode = false) {
  let b = value(CircuitBoard.create(layout, definitions));
  b = value(b.placePart(part('s', 'source', { positive:'a', negative:'g' }, { voltageVolts:5 })));
  b = value(b.placePart(part('r1', 'resistor', reverse ? { a:'d',b:'b' } : { a:'b',b:'d' }, { resistanceOhms: diode ? 330 : 1000 })));
  b = value(b.placePart(diode ? part('d', 'diode', { anode:'e',cathode:'h' }, {}) : part('r2','resistor',{ a:'e',b:'h' },{ resistanceOhms:1000 })));
  return value(b.setReference('i'));
}
const prepare = (b: CircuitBoard) => prepareOperatingPoint(compileCircuit(b), operatingPointCatalog);
const near = (actual: number | undefined, expected: number, tolerance: number) => { if (actual === undefined || Math.abs(actual - expected) > tolerance) throw Error(`${actual} != ${expected}`); };

/** Exercise wrapper failure independently of domain preflight, including identical vector shape. */
async function rawFailure() {
  const worker = new Worker(new URL('../../src/adapters/ngspice/worker.ts', import.meta.url), { type:'module' });
  const receive = () => new Promise<{ ready?: boolean; result?: { header: string; data: unknown }; error?: string[] }>((resolve, reject) => {
    worker.onmessage = event => resolve(event.data); worker.onerror = event => reject(Error(event.message));
  });
  const good = (title: string, volts: number) => `${title}\nV1 supply 0 ${volts}\nV2 supply 0 ${volts}\nR1 supply 0 1000\n.save v(supply) i(v1) i(v2)\n.op\n.end\n`;
  const valid = (title: string, volts: number) => `${title}\nV1 supply 0 ${volts}\nV2 other 0 0\nR1 supply 0 1000\nR2 other 0 1000\n.save v(supply) i(v1) i(v2)\n.op\n.end\n`;
  try {
    const ready = receive(); await ready;
    let response = receive(); worker.postMessage(valid('esrawone',5)); const prior = await response;
    if (!prior.result?.header.includes('Title: esrawone')) throw Error('Missing first raw title');
    response = receive(); worker.postMessage(`${good('esrawtwo',5).replace('V2 supply 0 5', 'V2 supply 0 3')}`); const failed = await response;
    if (!failed.error?.length || !failed.result?.header.includes('Title: esrawone') || JSON.stringify(failed.result.data) !== JSON.stringify(prior.result.data)) throw Error('Stale raw result was not detected');
    response = receive(); worker.postMessage(valid('esrawthree',8)); const recovered = await response;
    if (recovered.error?.length || !recovered.result?.header.includes('Title: esrawthree')) throw Error('Raw worker did not recover');
  } finally { worker.terminate(); }
  const fresh = new Worker(new URL('../../src/adapters/ngspice/worker.ts', import.meta.url), { type:'module' });
  const next = () => new Promise<unknown>((resolve, reject) => { fresh.onmessage = event => resolve(event.data); fresh.onerror = event => reject(Error(event.message)); });
  try {
    await next(); const failure = next(); fresh.postMessage(good('esfirstfailure',5).replace('V2 supply 0 5', 'V2 supply 0 3'));
    const observed = await Promise.race([failure.then(() => 'resolved'), new Promise<string>(resolve => setTimeout(() => resolve('timeout'), 3000))]);
    if (observed !== 'timeout') throw Error('Fresh-worker singular behavior changed');
  } finally { fresh.terminate(); }
}

async function run() {
  const adapter = createNgspiceAdapter();
  const solve = async (b: CircuitBoard, id: string) => {
    const prepared = prepare(b); if (!prepared.ok) throw Error(JSON.stringify(prepared.error));
    const result = await adapter.solve({ circuit: prepared.value, requestId:id, revision:1, scenario:'test' });
    if (result.status !== 'succeeded') throw Error(JSON.stringify(result.error));
    return { ...result.value, prepared: prepared.value };
  };
  const divider = await solve(board(), 'divider');
  const midpoint = divider.prepared.elements.find(e => e.partId === 'r1')!.terminals[1].net;
  near(divider.voltages[midpoint], 2.5, 1e-9); near(divider.currents.s, -0.0025, 1e-10); near(divider.currents.r1, 0.0025, 1e-10);
  near((5 - divider.voltages[midpoint]!) * divider.currents.r1!, 0.00625, 1e-10);
  const flipped = await solve(board(true), 'flipped'); near(flipped.currents.r1, -0.0025, 1e-10);
  const diode = await solve(board(false, true), 'diode'); near(diode.currents.d, 0.008625, 0.00005);
  let reversed = value(CircuitBoard.create(layout, definitions));
  reversed = value(reversed.placePart(part('s','source',{positive:'a',negative:'g'},{voltageVolts:5})));
  reversed = value(reversed.placePart(part('r','resistor',{a:'b',b:'d'},{resistanceOhms:330})));
  reversed = value(reversed.placePart(part('d','diode',{anode:'h',cathode:'e'},{})));
  reversed = value(reversed.setReference('i'));
  const reverseDiode = await solve(reversed, 'reverse'); near(reverseDiode.currents.d, 0, 1e-9);
  let floating = value(CircuitBoard.create(layout, definitions));
  floating = value(floating.placePart(part('s','source',{positive:'a',negative:'g'},{voltageVolts:5})));
  floating = value(floating.placePart(part('island','resistor',{a:'j',b:'d'},{resistanceOhms:1000})));
  floating = value(floating.setReference('h'));
  const invalid = prepare(floating); if (invalid.ok || invalid.error.code !== 'floating-island') throw Error('Floating island passed preflight');
  let shorted = value(CircuitBoard.create(layout, definitions));
  shorted = value(shorted.placePart(part('s','source',{positive:'a',negative:'b'},{voltageVolts:5})));
  shorted = value(shorted.setReference('c'));
  const shortResult = prepare(shorted); if (shortResult.ok || shortResult.error.code !== 'shorted-voltage-source') throw Error('Source short passed preflight');
  let open = value(CircuitBoard.create(layout, definitions));
  open = value(open.placePart(part('s','source',{positive:'a',negative:'g'},{voltageVolts:5})));
  open = value(open.placePart(part('r','resistor',{a:'d',b:'h'},{resistanceOhms:1000})));
  open = value(open.placePart(part('sw','switch',{a:'b',b:'e'},{closed:0})));
  open = value(open.setReference('i'));
  const openResult = await solve(open, 'open'); near(openResult.currents.r, 0, 1e-12);
  if (!openResult.unavailableCurrents.includes('sw')) throw Error('Switch current was fabricated');
  const sw = openResult.prepared.switches[0]!;
  near(openResult.voltages[sw.terminals[0].net]! - openResult.voltages[sw.terminals[1].net]!, 5, 1e-9);
  await rawFailure();
  return { divider: divider.currents, flipped: flipped.currents, diode: diode.currents.d, reverse: reverseDiode.currents.d, open: openResult.currents };
}
(window as unknown as { solverIntegration: () => Promise<unknown> }).solverIntegration = run;
