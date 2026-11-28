import { describe, expect, it } from 'vitest';
import { CircuitBoard, compileCircuit, operatingPointCatalog, prepareOperatingPoint } from './index';
import type { CompiledCircuit, OperatingPointCatalog, PartDefinition, Result } from './index';

const resistor: PartDefinition = {
  id: 'resistor', version: 1, model: { id: 'ideal-r', version: 1 },
  terminals: ['a', 'b'], parameters: { resistanceOhms: { min: -1e9, max: 1e9 } },
};
const voltageSource: PartDefinition = {
  id: 'source', version: 1, model: { id: 'ideal-vdc', version: 1 },
  terminals: ['positive', 'negative'], parameters: { voltageVolts: { min: -100, max: 100 } },
};
const button: PartDefinition = {
  id: 'button', version: 1, model: { id: 'ideal-switch', version: 1 },
  terminals: ['a', 'b'], parameters: { closed: { min: 0, max: 1 } },
};
const diode: PartDefinition = {
  id: 'diode', version: 1, model: { id: 'generic-diode', version: 1 },
  terminals: ['anode', 'cathode'], parameters: {},
};

interface Branch {
  id: string;
  definition: PartDefinition;
  first: string;
  second: string;
  parameters: Record<string, number>;
}

function value<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

function compile(branches: Branch[], reference: string | null = 'return'): CompiledCircuit {
  const groups = new Map<string, string[]>();
  if (reference !== null) groups.set(reference, ['reference']);
  groups.set('unused', ['spare']);

  const placements = branches.map(({ id, definition, first, second, parameters }) => {
    const terminals = Object.fromEntries([first, second].map((node, index) => {
      const hole = `${id}-${index}`;
      groups.set(node, [...(groups.get(node) ?? []), hole]);
      return [definition.terminals[index]!, hole];
    }));
    return { id, definition, terminals, parameters };
  });
  const definitions = [...new Set(branches.map(branch => branch.definition))];
  const conductiveGroups = [...groups.values()];
  let board = value(CircuitBoard.create({ id: 'fixture', version: 1, holes: conductiveGroups.flat(), conductiveGroups }, definitions));
  for (const placement of placements) board = value(board.placePart(placement));
  return compileCircuit(value(board.setReference(reference === null ? null : 'reference')));
}

const supply = (first = 'feed', second = 'return', voltageVolts = 5, id = 'v') =>
  ({ id, definition: voltageSource, first, second, parameters: { voltageVolts } });
const load = (first: string, second: string, id = 'r', resistanceOhms = 1000) =>
  ({ id, definition: resistor, first, second, parameters: { resistanceOhms } });
const contact = (first: string, second: string, closed: number, id = 'sw') =>
  ({ id, definition: button, first, second, parameters: { closed } });
const prepare = (compiled: CompiledCircuit) => prepareOperatingPoint(compiled, operatingPointCatalog);

describe('operating point catalog validation', () => {
  const models = operatingPointCatalog.models;
  const resistorEntry = models.find(model => model.kind === 'resistor')!;
  const sourceEntry = models.find(model => model.kind === 'dc-voltage-source')!;
  const diodeEntry = models.find(model => model.kind === 'generic-diode')!;

  it.each([
    ['blank revision', { ...operatingPointCatalog, revision: '   ' }],
    ['duplicate model version', { ...operatingPointCatalog, models: [...models, resistorEntry] }],
    ['nonpositive resistance range', { ...operatingPointCatalog, models: [{ ...resistorEntry, resistanceOhms: { min: 0, max: 1e9 } }] }],
    ['nonfinite voltage range', { ...operatingPointCatalog, models: [{ ...sourceEntry, voltageVolts: { min: -24, max: Infinity } }] }],
    ['nonfinite saturation current', { ...operatingPointCatalog, models: [{ ...diodeEntry, junction: { ...diodeEntry.junction, saturationCurrentAmps: NaN } }] }],
    ['negative series resistance', { ...operatingPointCatalog, models: [{ ...diodeEntry, junction: { ...diodeEntry.junction, seriesResistanceOhms: -1 } }] }],
    ['reversed source terminal metadata', { ...operatingPointCatalog, models: [{ ...sourceEntry, terminals: ['negative', 'positive'] }] }],
    ['invalid model version', { ...operatingPointCatalog, models: [{ ...resistorEntry, version: 0 }] }],
    ['missing provenance', { ...operatingPointCatalog, models: [{ ...diodeEntry, provenance: '' }] }],
    ['blank limitations', { ...operatingPointCatalog, models: [{ ...diodeEntry, limitations: ' ' }] }],
  ] satisfies [string, OperatingPointCatalog][])('rejects %s before any model lookup', (_case, catalog) => {
    expect(prepareOperatingPoint(compile([supply()]), catalog))
      .toMatchObject({ ok: false, error: { code: 'invalid-catalog', partIds: [] } });
  });

  it('detaches prepared diode parameters from the supplied catalog', () => {
    const junction = { ...diodeEntry.junction };
    const catalog = { ...operatingPointCatalog, models: [...models.filter(model => model !== diodeEntry), { ...diodeEntry, junction }] };
    const result = value(prepareOperatingPoint(compile([
      supply(), { id: 'd', definition: diode, first: 'feed', second: 'return', parameters: {} },
    ]), catalog));
    junction.seriesResistanceOhms = -1;
    expect(result.elements.find(element => element.kind === 'generic-diode')?.junction.seriesResistanceOhms).toBe(2);
  });
});

describe('operating point model validation', () => {
  it('preserves the ordered element terminals, model, parameters and explicit reference in a divider', () => {
    const compiled = compile([supply(), load('feed', 'middle', 'r1'), load('return', 'middle', 'r2')]);
    const result = value(prepare(compiled));
    const reference = compiled.referenceNet;
    const midpoint = compiled.connectivity.terminalNet('r1', 'b');
    const feed = compiled.connectivity.terminalNet('v', 'positive');
    expect(result.referenceNet).toBe(reference);
    expect(result.activeNets).toHaveLength(3);
    expect(result.activeNets).toEqual(expect.arrayContaining([reference, midpoint, feed]));
    expect(result.catalogRevision).toBe(operatingPointCatalog.revision);
    expect(result.elements).toContainEqual({
      kind: 'resistor', model: resistor.model, partId: 'r2', resistanceOhms: 1000,
      terminals: [{ name: 'a', net: reference }, { name: 'b', net: midpoint }],
    });
    expect(result.elements).toContainEqual({
      kind: 'dc-voltage-source', model: voltageSource.model, partId: 'v', voltageVolts: 5,
      terminals: [{ name: 'positive', net: feed }, { name: 'negative', net: reference }],
    });
    expect(result.activeNets).not.toContain(compiled.connectivity.holeNet('spare'));
  });

  it('accepts the fixed teaching diode with a versioned junction and signed orientation', () => {
    const result = value(prepare(compile([
      supply(), load('feed', 'before'), { id: 'd', definition: diode, first: 'return', second: 'before', parameters: {} },
    ])));
    expect(result.elements.find(element => element.partId === 'd')).toMatchObject({
      kind: 'generic-diode', model: diode.model,
      terminals: [{ name: 'anode', net: result.referenceNet }, { name: 'cathode' }],
      junction: { saturationCurrentAmps: 1e-20, emissionCoefficient: 2, seriesResistanceOhms: 2, breakdownVoltageVolts: 6, breakdownCurrentAmps: 1e-6 },
    });
  });

  it('rejects unknown model revisions, wrong terminal ordering and invalid values admitted by a board definition', () => {
    const compiled = compile([supply(), load('feed', 'return')]);
    const element = compiled.elements.find(branch => branch.partId === 'r')!;
    const validSource = compiled.elements.find(branch => branch.partId === 'v')!;
    const cases = [
      [{ ...element, model: { ...element.model, version: 2 } }, 'unknown-model'],
      [{ ...element, terminals: [...element.terminals].reverse() }, 'invalid-terminals'],
      [{ ...element, parameters: { resistanceOhms: 0 } }, 'invalid-parameters'],
      [{ ...element, parameters: { resistanceOhms: Infinity } }, 'invalid-parameters'],
      [{ ...element, parameters: { resistanceOhms: 1000, extra: 1 } }, 'invalid-parameters'],
    ] as const;
    for (const [invalid, code] of cases) {
      expect(prepare({ ...compiled, elements: [validSource, invalid] })).toMatchObject({ ok: false, error: { code, partIds: ['r'] } });
    }
    expect(prepare(compile([supply(), load('feed', 'return', 'r', -10)]))).toMatchObject({ ok: false, error: { code: 'invalid-parameters' } });
  });

  it('rejects switch settings between the open and closed choices', () => {
    expect(prepare(compile([supply(), contact('feed', 'return', 0.5)])))
      .toMatchObject({ ok: false, error: { code: 'invalid-parameters', partIds: ['sw'] } });
  });
});

describe('operating point reference and switch projection', () => {
  it('keeps both sides of an open switched loop referenced and omits the contact from active branches', () => {
    const compiled = compile([supply(), contact('feed', 'after', 0), load('after', 'return')]);
    const result = value(prepare(compiled));
    const a = compiled.connectivity.terminalNet('sw', 'a');
    const b = compiled.connectivity.terminalNet('sw', 'b');
    expect(a).not.toBe(b);
    expect(result.activeNets).toEqual(expect.arrayContaining([a, b]));
    expect(result.switches).toMatchObject([{ partId: 'sw', state: 'open', terminals: [{ name: 'a', net: a }, { name: 'b', net: b }] }]);
    expect(result.elements.map(element => element.partId)).toEqual(['r', 'v']);
  });

  it('merges closed contacts transitively and maps a reference through them without changing the physical board', () => {
    const compiled = compile([supply(), contact('before', 'after', 1), contact('after', 'return', 1, 'sw2'), load('feed', 'before')]);
    const result = value(prepare(compiled));
    const first = compiled.connectivity.terminalNet('sw', 'a')!;
    const second = compiled.connectivity.terminalNet('sw', 'b')!;
    expect(first).not.toBe(second);
    expect(first).not.toBe(compiled.referenceNet);
    expect(result.netByPhysicalNet.get(first)).toBe(result.referenceNet);
    expect(result.netByPhysicalNet.get(second)).toBe(result.referenceNet);
    expect(result.activeNets).toHaveLength(2);
    expect(result.switches.every(element => element.state === 'closed' && element.terminals.every(terminal => terminal.net === result.referenceNet))).toBe(true);
    expect(result.elements.map(element => element.partId)).toEqual(['r', 'v']);
  });

  it('requires a reference for active parts and accepts an inactive board without one', () => {
    expect(prepare(compile([supply()], null))).toMatchObject({ ok: false, error: { code: 'missing-reference', partIds: ['v'] } });
    expect(value(prepare(compile([contact('left', 'right', 0)], null)))).toMatchObject({ referenceNet: null, activeNets: [], elements: [] });
  });

  it('reports active floating islands even when an open switch links their physical endpoints to a referenced branch', () => {
    const compiled = compile([
      supply(), load('feed', 'return'), contact('feed', 'float-a', 0),
      supply('float-a', 'float-b', 5, 'v2'), load('float-a', 'float-b', 'r2'),
    ]);
    expect(prepare(compiled)).toMatchObject({ ok: false, error: { code: 'floating-island', partIds: ['r2', 'v2'] } });
  });
});

describe('direct ideal voltage source constraints', () => {
  it('rejects an ideal source shorted by the physical topology or by a closed switch', () => {
    for (const compiled of [compile([supply('return', 'return')]), compile([supply(), contact('feed', 'return', 1)])]) {
      expect(prepare(compiled)).toMatchObject({ ok: false, error: { code: 'shorted-voltage-source', partIds: ['v'] } });
    }
    expect(prepare(compile([supply(), contact('feed', 'return', 0)])).ok).toBe(true);
  });

  it('reports indeterminate current through a redundant zero-volt source', () => {
    expect(prepare(compile([supply('return', 'return', 0)])))
      .toMatchObject({ ok: false, error: { code: 'indeterminate-voltage-source-current', partIds: ['v'] } });
  });

  it('distinguishes equal parallel constraints from contradictory parallel constraints after normalizing polarity', () => {
    expect(prepare(compile([supply(), supply('return', 'feed', -5, 'v2')])))
      .toMatchObject({ ok: false, error: { code: 'indeterminate-voltage-source-current', partIds: ['v', 'v2'] } });
    expect(prepare(compile([supply(), supply('return', 'feed', 5, 'v2')])))
      .toMatchObject({ ok: false, error: { code: 'conflicting-voltage-sources', partIds: ['v', 'v2'] } });
  });
});
