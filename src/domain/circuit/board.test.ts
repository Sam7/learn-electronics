import { describe, expect, it } from 'vitest';
import { CircuitBoard, compileCircuit, equivalentCircuits, inspectConnectivity, type BoardLayout, type PartDefinition, type Result } from './index';

const layout: BoardLayout = {
  id: 'board', version: 1,
  holes: ['A1', 'B1', 'C1', 'A2', 'B2', 'C2', 'L1', 'L2', 'R1', 'R2'],
  conductiveGroups: [['A1', 'B1', 'C1'], ['A2', 'B2', 'C2'], ['L1', 'L2'], ['R1', 'R2']],
};
const resistor: PartDefinition = { id: 'resistor', version: 1, model: { id: 'ideal-r', version: 1 }, terminals: ['a', 'b'], parameters: { resistanceOhms: { min: 1, max: 1e9 } } };
const value = <T>(result: Result<T>): T => {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
};
const empty = () => value(CircuitBoard.create(layout, [resistor]));

describe('snapshot restore', () => {
  it('round-trips a reference-only save against trusted versions and rejects tampering', () => {
    let board = value(empty().placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }));
    board = value(value(board.connect('B1', 'L1')).setReference('A2'));
    const saved = board.serialize();
    expect(saved).toEqual({ schemaVersion: 1, layout: { id: 'board', version: 1 }, parts: [{ id: 'r', definition: { id: 'resistor', version: 1 }, model: { id: 'ideal-r', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }], jumpers: [{ from: 'B1', to: 'L1' }], reference: 'A2' });
    expect(value(CircuitBoard.restore(saved, layout, [resistor])).serialize()).toEqual(saved);
    expect(CircuitBoard.restore({ ...saved, layout: { id: 'board', version: 2 } }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.restore({ ...saved, parts: [{ ...saved.parts[0], model: { id: 'other', version: 1 } }] }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.restore({ ...saved, parts: [{ ...saved.parts[0], definition: { id: 'resistor', version: 2 } }] }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.restore({ ...saved, parts: [{ ...saved.parts[0], parameters: { resistanceOhms: -1 } }] }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.restore({ ...saved, reference: 'missing' }, layout, [resistor]).ok).toBe(false);
  });
  it('returns invalid-snapshot for malformed saved data without throwing', () => {
    const valid = empty().snapshot();
    const malformed: unknown[] = [null, {}, { ...valid, layout: null }, { ...valid, layout: { ...layout, conductiveGroups: null } },
      { ...valid, definitions: null }, { ...valid, definitions: [{ ...resistor, terminals: null }] },
      { ...valid, parts: [{ id: 'r', definition: resistor, parameters: { resistanceOhms: 1000 } }] },
      { ...valid, parts: [{ id: 'r', definition: resistor, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: '1000' } }] },
      { ...valid, jumpers: [null] }, { ...valid, reference: 42 }, { ...valid, extra: () => 1 }];
    for (const input of malformed) expect(CircuitBoard.fromSnapshot(input, layout, [resistor])).toMatchObject({ ok: false, error: { code: 'invalid-snapshot' } });
  });

  it('refuses saved layout or catalog changes under trusted version references', () => {
    const saved = empty().snapshot();
    expect(CircuitBoard.fromSnapshot(saved, layout, [resistor]).ok).toBe(true);
    const alteredLayout = { ...layout, conductiveGroups: [['A1', 'R1']] };
    expect(CircuitBoard.fromSnapshot({ ...saved, layout: alteredLayout }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.fromSnapshot({ ...saved, definitions: [{ ...resistor, model: { id: 'other', version: 1 } }] }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.fromSnapshot({ ...saved, definitions: [{ ...resistor, parameters: { resistanceOhms: { min: 0, max: 1e9 } } }] }, layout, [resistor]).ok).toBe(false);
    expect(CircuitBoard.fromSnapshot(saved, { ...layout, version: 2 }, [resistor]).ok).toBe(false);
  });
});

describe('electrical topology compilation', () => {
  it('preserves ordered terminals, references and element identities across equivalent layouts', () => {
    const place = (a: string, b: string) => value(empty().placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a, b }, parameters: { resistanceOhms: 1000 } }));
    const left = compileCircuit(value(place('A1', 'A2').setReference('B2')));
    const right = compileCircuit(value(place('L1', 'R1').setReference('R2')));
    expect(left.elements[0]).toMatchObject({ partId: 'r', definition: { id: 'resistor', version: 1 }, model: { id: 'ideal-r', version: 1 }, parameters: { resistanceOhms: 1000 }, terminals: [{ name: 'a' }, { name: 'b' }] });
    expect(left.elements[0]?.terminals[1]?.net).toBe(left.referenceNet);
    expect(equivalentCircuits(left, right)).toBe(true);
    expect(equivalentCircuits(left, compileCircuit(value(place('L1', 'R1').setReference('L2'))))).toBe(false);
    expect(equivalentCircuits(left, compileCircuit(value(value(place('L1', 'R1').setReference('R2')).setParameters('r', { resistanceOhms: 470 }))))).toBe(false);
    expect(equivalentCircuits(left, compileCircuit(value(place('L1', 'R1').setReference(null))))).toBe(false);
  });

  it('recognizes equivalent element partitions with different physical wiring', () => {
    const first = value(value(value(empty().placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } })).connect('B2', 'R1')).setReference('R2'));
    const otherLayout: BoardLayout = { id: 'other', version: 1, holes: ['x', 'y', 'z', 'w'], conductiveGroups: [['x', 'y'], ['z', 'w']] };
    const other = value(value(value(CircuitBoard.create(otherLayout, [resistor])).placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'x', b: 'z' }, parameters: { resistanceOhms: 1000 } })).setReference('w'));
    expect(equivalentCircuits(compileCircuit(first), compileCircuit(other))).toBe(true);
  });

  it('compares shared nets between corresponding elements, independent of net names', () => {
    const build = (secondA: string, secondB: string) => {
      let b = value(empty().placePart({ id: 'r1', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }));
      b = value(b.placePart({ id: 'r2', definition: { id: 'resistor', version: 1 }, terminals: { a: secondA, b: secondB }, parameters: { resistanceOhms: 1000 } }));
      return compileCircuit(value(b.setReference('C2')));
    };
    const series = build('B2', 'L1');
    expect(equivalentCircuits(series, build('C2', 'R1'))).toBe(true);
    expect(equivalentCircuits(series, build('B1', 'L1'))).toBe(false);
  });
});

describe('CircuitBoard', () => {
  it('rejects invalid layouts and part definitions', () => {
    expect(CircuitBoard.create({ ...layout, holes: ['x', 'x'], conductiveGroups: [] }, [resistor]).ok).toBe(false);
    expect(CircuitBoard.create({ ...layout, conductiveGroups: [['missing']] }, [resistor]).ok).toBe(false);
    expect(CircuitBoard.create(layout, [{ ...resistor, terminals: ['a', 'a'] }]).ok).toBe(false);
    expect(CircuitBoard.create(layout, [{ ...resistor, model: { id: '', version: 1 } }]).ok).toBe(false);
  });

  it('enforces placement, values, unique identities and socket occupancy atomically', () => {
    const board = empty();
    const placed = value(board.placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }));
    expect(board.snapshot().parts).toHaveLength(0);
    expect(placed.placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'B1', b: 'B2' }, parameters: { resistanceOhms: 1000 } }).ok).toBe(false);
    expect(placed.placePart({ id: 's', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'B2' }, parameters: { resistanceOhms: 1000 } }).ok).toBe(false);
    expect(board.placePart({ id: 'x', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: NaN } }).ok).toBe(false);
    expect(board.placePart({ id: 'x', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', c: 'A2' }, parameters: { resistanceOhms: 1000 } }).ok).toBe(false);
    expect(placed.connect('A1', 'R1').ok).toBe(false);
    expect(placed.snapshot().parts).toHaveLength(1);
  });

  it('connects explicit endpoints, keeps split rails apart, and maps terminals and reference', () => {
    let board = empty();
    board = value(board.placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }));
    board = value(board.connect('B1', 'L1'));
    board = value(board.setReference('A2'));
    const nets = inspectConnectivity(board.snapshot());
    expect(nets.sameNet('A1', 'L2')).toBe(true);
    expect(nets.sameNet('L2', 'R1')).toBe(false);
    expect(nets.terminalNet('r', 'a')).toBe(nets.holeNet('L2'));
    expect(nets.referenceNet).toBe(nets.terminalNet('r', 'b'));
    expect(nets.referenceNet).not.toBe(nets.holeNet('R1'));
    expect(nets.sameNet('unknown', 'unknown')).toBe(false);
  });

  it('rejects duplicate jumper endpoints but permits redundant same-net jumpers', () => {
    const board = value(empty().connect('A1', 'B1'));
    expect(board.connect('B1', 'A1').ok).toBe(false);
    expect(board.connect('C1', 'A2').ok).toBe(true);
    expect(board.connect('R1', 'missing').ok).toBe(false);
  });

  it('supports move, removal, and immutable snapshots without deleting hole jumpers', () => {
    let board = value(empty().connect('B1', 'L1'));
    board = value(board.placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } }));
    const before = board.snapshot();
    expect(board.movePart('r', { a: 'B1', b: 'B2' }).ok).toBe(false);
    const moved = value(board.movePart('r', { a: 'C1', b: 'C2' }));
    const removed = value(moved.removePart('r'));
    expect(before.parts[0]?.terminals.a).toBe('A1');
    expect(removed.snapshot().jumpers).toHaveLength(1);
    expect(inspectConnectivity(removed.snapshot()).sameNet('A1', 'L2')).toBe(true);
    (before.parts as unknown as { id: string }[])[0]!.id = 'changed';
    expect(board.snapshot().parts[0]?.id).toBe('r');
  });

  it('validates fixed footprints, parameter updates and detached input', () => {
    const fixed = { ...resistor, allowedPlacements: [{ a: 'A1', b: 'A2' }] };
    const board = value(CircuitBoard.create(layout, [fixed]));
    expect(board.placePart({ id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'B1', b: 'B2' }, parameters: { resistanceOhms: 1000 } }).ok).toBe(false);
    const part = { id: 'r', definition: { id: 'resistor', version: 1 }, terminals: { a: 'A1', b: 'A2' }, parameters: { resistanceOhms: 1000 } };
    const placed = value(board.placePart(part));
    part.parameters.resistanceOhms = 2000;
    expect(placed.snapshot().parts[0]?.parameters.resistanceOhms).toBe(1000);
    expect(placed.setParameters('r', { resistanceOhms: Infinity }).ok).toBe(false);
    expect(value(placed.setParameters('r', { resistanceOhms: 470 })).snapshot().parts[0]?.parameters.resistanceOhms).toBe(470);
    expect(board.setReference('missing').ok).toBe(false);
    expect(inspectConnectivity(board.snapshot()).referenceNet).toBeNull();
  });

  it('produces deterministic maps regardless of input group or jumper order', () => {
    const a = value(value(empty().connect('A1', 'L1')).connect('A2', 'R1'));
    const b = value(value(empty().connect('R1', 'A2')).connect('L1', 'A1'));
    expect(inspectConnectivity(a.snapshot()).nets).toEqual(inspectConnectivity(b.snapshot()).nets);
  });
});
