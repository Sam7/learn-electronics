import { expect, it } from 'vitest';
import { assessPowerRating, compileCircuit, operatingPointCatalog, prepareOperatingPoint } from '../domain/circuit';
import { starterBoard, part } from './board';
import { assessResistorRatings, voltageBetween } from '../application';

const required = <T,>(r: {ok:true;value:T}|{ok:false}) => { if (!r.ok) throw Error('fixture'); return r.value; };
it('observes signed voltages only on solved nets', () => {
  const board = required(starterBoard().setReference('N2'));
  const compiled = compileCircuit(board);
  const prepared = required(prepareOperatingPoint(compiled, operatingPointCatalog));
  const net = (hole: string) => prepared.netByPhysicalNet.get(compiled.connectivity.holeNet(hole)!)!;
  const run = { compiled, prepared, readings: { engineRevision:'test', catalogRevision:prepared.catalogRevision, voltages:{[net('C1')]:5,[net('C5')]:0,[net('N2')]:0}, currents:{}, unavailableCurrents:[] } };
  expect(voltageBetween(run,'C1','C5')).toEqual({ok:true,volts:5});
  expect(voltageBetween(run,'C5','C1')).toEqual({ok:true,volts:-5});
  expect(voltageBetween(run,'A1','C1')).toEqual({ok:true,volts:0});
  expect(voltageBetween(run,'A9','A9')).toEqual({ok:false,reason:'unobserved-net'});
  expect(voltageBetween(run,'no-such-hole','C1')).toEqual({ok:false,reason:'unknown-hole'});
});
it('projects a series ammeter and rejects bypass or supply conflict', () => {
  let board = required(starterBoard().setReference('N2'));
  board = required(board.removePart('switch-1'));
  board = required(board.placePart(part('ammeter','meter','C1','C5')));
  const prepared = required(prepareOperatingPoint(compileCircuit(board),operatingPointCatalog));
  expect(prepared.elements.find(e => e.partId === 'meter')).toMatchObject({kind:'dc-voltage-source',voltageVolts:0,terminals:[{name:'red'},{name:'black'}]});
  board = required(board.connect('E1','E5'));
  expect(prepareOperatingPoint(compileCircuit(board),operatingPointCatalog)).toMatchObject({ok:false,error:{code:'indeterminate-voltage-source-current',partIds:['meter']}});
  let across = required(starterBoard().setReference('N2'));
  across = required(across.placePart(part('ammeter','meter','E1','E3')));
  expect(prepareOperatingPoint(compileCircuit(across),operatingPointCatalog)).toMatchObject({ok:false,error:{code:'conflicting-voltage-sources'}});
});
it('compares absorbed power against a documented rating and preserves unknown evidence', () => {
  const rated = operatingPointCatalog.models.find(m => m.id === 'mrs16-51r1')!;
  const generic = operatingPointCatalog.models.find(m => m.id === 'ideal-r')!;
  expect(assessPowerRating(rated, 5, 0, 5/51.1)).toMatchObject({status:'above',watts:expect.closeTo(25/51.1),limitWatts:0.4});
  expect(assessPowerRating(rated, 0, 5, -5/51.1)).toMatchObject({status:'above',watts:expect.closeTo(25/51.1)});
  expect(assessPowerRating(rated, 1, 0, 0.4)).toMatchObject({status:'within',watts:0.4});
  expect(assessPowerRating(rated, 2.5, 0, 5/102.2)).toMatchObject({status:'within',watts:expect.closeTo(6.25/51.1)});
  expect(assessPowerRating(rated, undefined, 0, 1)).toEqual({status:'unavailable'});
  expect(assessPowerRating(generic, 5, 0, 0.005)).toEqual({status:'unrated'});
});
it('assesses every resistor using the supplied catalog, including another rated model and missing evidence', () => {
  const compiled = compileCircuit(required(starterBoard().setReference('N2')));
  const prepared = required(prepareOperatingPoint(compiled, operatingPointCatalog));
  const resistor = prepared.elements.find(e => e.kind === 'resistor')!;
  const generic = operatingPointCatalog.models.find(m => m.kind === 'resistor' && m.id === 'ideal-r')!;
  const alternate = { ...generic, id: 'alternate', powerRating: { watts: 0.1, condition: 'test condition', source: 'test source' } };
  const catalog = { ...operatingPointCatalog, models: [...operatingPointCatalog.models, alternate] };
  const circuit = { ...prepared, elements: [resistor, { ...resistor, partId: 'other', model: { id: 'alternate', version: 1 } }, { ...resistor, partId: 'missing', model: { id: 'alternate', version: 1 } }] };
  const [a,b] = resistor.terminals;
  const readings = { engineRevision:'test', catalogRevision:catalog.revision, voltages:{[a.net]:5,[b.net]:0}, currents:{'resistor-1':0.005, other:0.05}, unavailableCurrents:[] };
  expect(assessResistorRatings(circuit, readings, catalog)).toEqual([
    { partId:'resistor-1', status:'unrated' },
    expect.objectContaining({ partId:'other', status:'above', watts:0.25, limitWatts:0.1, condition:'test condition' }),
    { partId:'missing', status:'unavailable' },
  ]);
});
