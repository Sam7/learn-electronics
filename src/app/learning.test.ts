import { expect, it } from 'vitest';
import { assessScenarios } from '../application';
import type { Simulator } from '../application';
import { rehearsal } from '../curriculum';
import { starterBoard } from './board';
import { operatingPointCatalog } from '../domain/circuit';
it('runs declared scenarios on separate clones and rejects missing roles', async () => {
  const board = starterBoard(); const referenced = board.setReference('N2'); if (!referenced.ok) throw Error('fixture');
  const seen: string[] = [];
  const simulator: Simulator = { async solve(request) { seen.push(`${request.scenario}:${request.circuit.switches[0]?.state}`); return {status:'succeeded',requestId:request.requestId,revision:request.revision,scenario:request.scenario,value:{engineRevision:'fake',catalogRevision:'fake',voltages:{},currents:{'resistor-1':request.scenario === 'open' ? 0 : 0.005},unavailableCurrents:[]}}; } };
  const result = await assessScenarios(referenced.value,4,rehearsal,simulator,undefined,operatingPointCatalog);
  expect(result).toMatchObject({status:'available',evidence:{open:{load:0},closed:{load:0.005}}});
  expect(seen).toEqual(['open:open','closed:closed']);
  expect(board.snapshot().parts.find(part => part.id === 'switch-1')?.parameters.closed).toBe(0);
  expect((await assessScenarios(referenced.value,4,{...rehearsal,roles:rehearsal.roles.map(role => role.id === 'load' ? {...role,partId:'missing'} : role)},simulator,undefined,operatingPointCatalog)).status).toBe('unavailable');
});
it('rejects aborted and failed evidence', async () => {
  const referenced = starterBoard().setReference('N2'); if (!referenced.ok) throw Error('fixture');
  const controller = new AbortController();
  const simulator: Simulator = { async solve(request) { controller.abort(); return {status:'succeeded',requestId:request.requestId,revision:request.revision,scenario:request.scenario,value:{engineRevision:'fake',catalogRevision:'fake',voltages:{},currents:{'resistor-1':0},unavailableCurrents:[]}}; } };
  expect((await assessScenarios(referenced.value,1,rehearsal,simulator,controller.signal,operatingPointCatalog)).status).toBe('unavailable');
  const failed: Simulator = { async solve(request) { return {status:'failed',requestId:request.requestId,revision:request.revision,scenario:request.scenario,error:{code:'failure',message:'failure'}}; } };
  expect((await assessScenarios(referenced.value,1,rehearsal,failed,undefined,operatingPointCatalog)).status).toBe('unavailable');
});
it('uses the supplied catalog to prepare scenario circuits', async () => {
  const referenced = starterBoard().setReference('N2'); if (!referenced.ok) throw Error('fixture');
  const simulator: Simulator = { async solve() { throw Error('should not solve with missing models'); } };
  expect(await assessScenarios(referenced.value, 1, rehearsal, simulator, undefined, { ...operatingPointCatalog, models: [] })).toEqual({status:'unavailable'});
});
