import { describe, expect, it } from 'vitest';
import { NgspiceAdapter, type WorkerTransport } from './adapter';
import type { PreparedOperatingPoint } from '../../domain/circuit';

const circuit: PreparedOperatingPoint = {
  catalogRevision: 'test', referenceNet: 'g', activeNets: ['g', 'v'], netByPhysicalNet: new Map([['g', 'g'], ['v', 'v']]), switches: [],
  elements: [
    { partId: 's', kind: 'dc-voltage-source', model: { id: 'ideal-vdc', version: 1 }, voltageVolts: 5, terminals: [{ name: 'positive', net: 'v' }, { name: 'negative', net: 'g' }] },
    { partId: 'r', kind: 'resistor', model: { id: 'ideal-r', version: 1 }, resistanceOhms: 1000, terminals: [{ name: 'a', net: 'v' }, { name: 'b', net: 'g' }] },
  ],
};

class FakeWorker implements WorkerTransport {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  sent = '';
  postMessage(value: string) { this.sent = value; }
  terminate() { this.terminated = true; }
  emit(data: unknown) { this.onmessage?.({ data } as MessageEvent); }
}

const raw = (title: string) => ({ header: `Title: ${title}\nPlotname: Operating Point\nFlags: real\nCommand: ngspice-45.2\n`, dataType: 'real', numPoints: 1, data: [
  { name: 'v(n1)', type: 'voltage', values: [5] },
  { name: 'i(v1)', type: 'current', values: [-0.005] },
  { name: 'i(@r2[i])', type: 'current', values: [0.005] },
] });
const request = { circuit, requestId: 'one', revision: 1, scenario: 'default' } as const;
const token = (worker: FakeWorker) => worker.sent.split('\n')[0]!;

describe('ngspice worker adapter', () => {
  it('preserves currents for part IDs that are object prototype names', async () => {
    const worker = new FakeWorker();
    const adapter = new NgspiceAdapter(() => worker, { startupMs: 100, solveMs: 100 });
    const namedCircuit: PreparedOperatingPoint = {
      ...circuit,
      elements: circuit.elements.map(element => element.partId === 'r' ? { ...element, partId: '__proto__' } : element),
    };
    const pending = adapter.solve({ ...request, circuit: namedCircuit });
    worker.emit({ ready: true }); await Promise.resolve();
    worker.emit({ result: raw(token(worker)), error: [] });
    const result = await pending;
    expect(result.status).toBe('succeeded');
    if (result.status !== 'succeeded') throw new Error('Expected operating-point results');
    expect(Object.hasOwn(result.value.currents, '__proto__')).toBe(true);
    expect(result.value.currents['__proto__']).toBe(0.005);
    expect(result.value.currents['toString']).toBeUndefined();
  });

  it('maps fresh operating point values and rejects same-shape stale vectors', async () => {
    const worker = new FakeWorker();
    const adapter = new NgspiceAdapter(() => worker, { startupMs: 100, solveMs: 100 });
    const first = adapter.solve(request); worker.emit({ ready: true });
    await Promise.resolve(); worker.emit({ result: raw(token(worker)), error: [] });
    const result = await first;
    expect(result.status).toBe('succeeded');
    if (result.status === 'succeeded') {
      expect(result.value.voltages.v).toBe(5);
      expect(result.value.currents.s).toBe(-0.005);
      expect(result.value.currents.r).toBe(0.005);
    }
    const stale = token(worker);
    const second = adapter.solve({ ...request, requestId: 'two' });
    await Promise.resolve(); worker.emit({ result: raw(stale), error: [] });
    expect(await second).toMatchObject({ status: 'failed', error: { code: 'stale-output' } });
    expect(worker.terminated).toBe(true);
  });

  it('rejects a missing or nonfinite vector', async () => {
    const worker = new FakeWorker(); const adapter = new NgspiceAdapter(() => worker, { startupMs: 100, solveMs: 100 });
    const pending = adapter.solve(request); worker.emit({ ready: true }); await Promise.resolve();
    const result = raw(token(worker)); result.data[0]!.values[0] = Infinity;
    worker.emit({ result, error: [] });
    expect(await pending).toMatchObject({ status: 'failed', error: { code: 'invalid-output' } });
  });

  it('terminates a timed-out worker and recovers on the next generation', async () => {
    const workers: FakeWorker[] = [];
    const adapter = new NgspiceAdapter(() => { const worker = new FakeWorker(); workers.push(worker); return worker; }, { startupMs: 10, solveMs: 10 });
    const failed = await adapter.solve(request);
    expect(failed).toMatchObject({ status: 'failed', error: { code: 'startup-timeout' } });
    expect(workers[0]?.terminated).toBe(true);
    const pending = adapter.solve(request); workers[1]!.emit({ ready: true }); await Promise.resolve();
    workers[1]!.emit({ result: raw(token(workers[1]!)), error: [] });
    expect((await pending).status).toBe('succeeded');
  });

  it('times out a hung solve and rejects concurrent requests', async () => {
    const worker = new FakeWorker(); const adapter = new NgspiceAdapter(() => worker, { startupMs: 100, solveMs: 10 });
    const pending = adapter.solve(request); worker.emit({ ready: true }); await Promise.resolve();
    expect(await adapter.solve(request)).toMatchObject({ status: 'failed', error: { code: 'busy' } });
    expect(await pending).toMatchObject({ status: 'failed', error: { code: 'solve-timeout' } });
    expect(worker.terminated).toBe(true);
  });

  it('rejects an aborted solve even when its output looks fresh', async () => {
    const worker = new FakeWorker(); const adapter = new NgspiceAdapter(() => worker, { startupMs: 100, solveMs: 100 });
    const pending = adapter.solve(request); worker.emit({ ready: true }); await Promise.resolve();
    worker.emit({ result: raw(token(worker)), error: ['run simulation(s) aborted'] });
    expect(await pending).toMatchObject({ status: 'failed', error: { code: 'solver-error' } });
  });

  it('cancels once, ignores late replies and recovers with a new worker', async () => {
    const workers: FakeWorker[] = [];
    const adapter = new NgspiceAdapter(() => { const worker = new FakeWorker(); workers.push(worker); return worker; }, { startupMs: 100, solveMs: 100 });
    const controller = new AbortController(); const pending = adapter.solve(request, controller.signal);
    workers[0]!.emit({ ready: true }); await Promise.resolve(); controller.abort();
    expect(await pending).toMatchObject({ status: 'failed', error: { code: 'cancelled' } });
    workers[0]!.emit({ result: raw(token(workers[0]!)), error: [] });
    const next = adapter.solve(request); workers[1]!.emit({ ready: true }); await Promise.resolve();
    workers[1]!.emit({ result: raw(token(workers[1]!)), error: [] });
    expect((await next).status).toBe('succeeded');
  });
});
