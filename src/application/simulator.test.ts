import { expect, it } from 'vitest';
import { isCurrentSimulation, SimulationSession, type SimulationOutcome, type SimulationRequest } from './index';
import type { PreparedOperatingPoint } from '../domain/circuit';

it('rejects a late response for an earlier request, revision or scenario', () => {
  const outcome: SimulationOutcome = { status:'failed', requestId:'r1', revision:7, scenario:'released', error:{ code:'cancelled', message:'Cancelled' } };
  expect(isCurrentSimulation(outcome, { requestId:'r1', revision:7, scenario:'released' })).toBe(true);
  expect(isCurrentSimulation(outcome, { requestId:'r2', revision:7, scenario:'released' })).toBe(false);
  expect(isCurrentSimulation(outcome, { requestId:'r1', revision:8, scenario:'released' })).toBe(false);
  expect(isCurrentSimulation(outcome, { requestId:'r1', revision:7, scenario:'pressed' })).toBe(false);
});

it('withholds an older response after a newer request or an edit', async () => {
  let resolve!: (outcome: SimulationOutcome) => void;
  const session = new SimulationSession({ solve: () => new Promise(done => { resolve = done; }) });
  const request: SimulationRequest = { circuit: {} as PreparedOperatingPoint, requestId:'one', revision:1, scenario:'default' };
  const pending = session.solve(request);
  session.invalidate();
  resolve({ status:'succeeded', requestId:'one', revision:1, scenario:'default', value:{ engineRevision:'e', catalogRevision:'c', voltages:{ n:5 }, currents:{}, unavailableCurrents:[] } });
  expect(await pending).toMatchObject({ status:'failed', error:{ code:'stale-request' } });
});
