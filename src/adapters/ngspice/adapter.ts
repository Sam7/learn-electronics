import type { SimulationOutcome, SimulationRequest, Simulator } from '../../application';
import { encodeOperatingPoint } from './encoding';

export interface WorkerTransport {
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(value: string): void;
  terminate(): void;
}
interface Limits { readonly startupMs: number; readonly solveMs: number }
type Row = { result?: unknown; error?: unknown; thrown?: unknown };
let sequence = 0;

export class NgspiceAdapter implements Simulator {
  private worker: WorkerTransport | undefined;
  private ready = false;
  private busy = false;
  constructor(private readonly createWorker: () => WorkerTransport, private readonly limits: Limits = { startupMs: 15000, solveMs: 10000 }) {}

  async solve(request: SimulationRequest, signal?: AbortSignal): Promise<SimulationOutcome> {
    const identity = { requestId: request.requestId, revision: request.revision, scenario: request.scenario };
    const fail = (code: string, message: string): SimulationOutcome => ({ status: 'failed', ...identity, error: { code, message } });
    if (this.busy) return fail('busy', 'A simulation is already running.');
    if (signal?.aborted) return fail('cancelled', 'Simulation was cancelled.');
    const title = `es${Date.now().toString(36)}${(++sequence).toString(36)}`;
    let encoded: ReturnType<typeof encodeOperatingPoint>;
    try { encoded = encodeOperatingPoint(request.circuit, title); } catch { return fail('invalid-circuit', 'This circuit cannot be simulated.'); }
    this.busy = true;
    try {
      if (!this.worker) { this.worker = this.createWorker(); this.ready = false; }
      const worker = this.worker;
      if (!this.ready) {
        const startup = await this.wait(worker, this.limits.startupMs, signal, 'startup-timeout', true);
        if (!startup.ok) { this.invalidate(worker); return fail(startup.code, startup.message); }
        this.ready = true;
      }
      const waiting = this.wait(worker, this.limits.solveMs, signal, 'solve-timeout', false);
      worker.postMessage(encoded.netlist);
      const response = await waiting;
      if (!response.ok) { this.invalidate(worker); return fail(response.code, response.message); }
      const row = response.value as Row;
      if (row.thrown || !Array.isArray(row.error) || row.error.length) { this.invalidate(worker); return fail('solver-error', 'ngspice reported a simulation error.'); }
      const raw = row.result as { header?: unknown; dataType?: unknown; numPoints?: unknown; data?: unknown } | undefined;
      if (typeof raw?.header !== 'string' || !raw.header.split(/\r?\n/).includes(`Title: ${title}`)) { this.invalidate(worker); return fail('stale-output', 'Solver output did not match this request.'); }
      if (!raw.header.split(/\r?\n/).includes('Plotname: Operating Point') || !raw.header.split(/\r?\n/).includes('Flags: real') || raw.dataType !== 'real' || raw.numPoints !== 1 || !Array.isArray(raw.data)) { this.invalidate(worker); return fail('invalid-output', 'Solver output has an unexpected shape.'); }
      const data = raw.data as { name?: unknown; type?: unknown; values?: unknown }[];
      const read = (name: string, type: string): number | undefined => {
        const matches = data.filter(item => item && item.name === name && item.type === type);
        const values = matches.length === 1 ? matches[0]?.values : undefined;
        return Array.isArray(values) && values.length === 1 && typeof values[0] === 'number' && Number.isFinite(values[0]) ? values[0] : undefined;
      };
      const voltages: Record<string, number> = Object.create(null);
      const currents: Record<string, number> = Object.create(null);
      voltages[request.circuit.referenceNet!] = 0;
      for (const [net, vector] of encoded.voltages) { const value = read(vector, 'voltage'); if (value === undefined) { this.invalidate(worker); return fail('invalid-output', `Missing or invalid ${vector}.`); } voltages[net] = value; }
      for (const [part, vector] of encoded.currents) { const value = read(vector, 'current'); if (value === undefined) { this.invalidate(worker); return fail('invalid-output', `Missing or invalid ${vector}.`); } currents[part] = value; }
      return { status: 'succeeded', ...identity, value: { engineRevision: 'eecircuit-engine@1.9.0', catalogRevision: request.circuit.catalogRevision, voltages, currents, unavailableCurrents: request.circuit.switches.map(part => part.partId) } };
    } catch { if (this.worker) this.invalidate(this.worker); return fail('worker-error', 'The simulation worker failed.'); }
    finally { this.busy = false; }
  }

  private invalidate(worker: WorkerTransport) { worker.terminate(); if (this.worker === worker) { this.worker = undefined; this.ready = false; } }
  private wait(worker: WorkerTransport, ms: number, signal: AbortSignal | undefined, timeoutCode: string, startup: boolean): Promise<{ ok: true; value: unknown } | { ok: false; code: string; message: string }> {
    return new Promise(resolve => {
      let settled = false;
      const finish = (result: { ok: true; value: unknown } | { ok: false; code: string; message: string }) => {
        if (settled) return; settled = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); worker.onmessage = null; worker.onerror = null; resolve(result);
      };
      const abort = () => finish({ ok: false, code: 'cancelled', message: 'Simulation was cancelled.' });
      const timer = setTimeout(() => finish({ ok: false, code: timeoutCode, message: 'The simulation worker timed out.' }), ms);
      worker.onerror = () => finish({ ok: false, code: 'worker-error', message: 'The simulation worker failed.' });
      worker.onmessage = event => { if (!startup || event.data?.ready === true) finish({ ok: true, value: event.data }); };
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) abort();
    });
  }
}
