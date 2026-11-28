import type { BoardLayout, BoardSnapshot, PartDefinition, PartPlacement, Result, SavedBoard, VersionRef } from './types';

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, error: { code, message } });
const validName = (value: string) => typeof value === 'string' && value.trim().length > 0;
const validRef = (value: VersionRef) => value != null && validName(value.id) && Number.isSafeInteger(value.version) && value.version > 0;
const key = (ref: VersionRef) => JSON.stringify([ref.id, ref.version]);
const equalKeys = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((item) => b.includes(item));
const clone = <T>(value: T): T => structuredClone(value);
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const dataTree = (value: unknown, seen = new Set<object>()): boolean => {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value !== 'object' || seen.has(value) || (!Array.isArray(value) && !record(value))) return false;
  seen.add(value);
  const valid = Object.values(value).every((child) => dataTree(child, seen));
  seen.delete(value);
  return valid;
};
const refShape = (value: unknown): boolean => record(value) && typeof value.id === 'string' && typeof value.version === 'number';
const stringRecord = (value: unknown): boolean => record(value) && Object.values(value).every((item) => typeof item === 'string');
const snapshotShape = (value: unknown): value is BoardSnapshot => {
  if (!record(value) || !record(value.layout) || !refShape(value.layout) || !Array.isArray(value.layout.holes) || !value.layout.holes.every((h: unknown) => typeof h === 'string') || !Array.isArray(value.layout.conductiveGroups) || !value.layout.conductiveGroups.every((g: unknown) => Array.isArray(g) && g.every((h: unknown) => typeof h === 'string'))) return false;
  if (!Array.isArray(value.definitions) || !value.definitions.every((d: unknown) => record(d) && refShape(d) && refShape(d.model) && Array.isArray(d.terminals) && d.terminals.every((t: unknown) => typeof t === 'string') && record(d.parameters) && Object.values(d.parameters).every((r) => record(r) && typeof r.min === 'number' && typeof r.max === 'number') && (d.allowedPlacements === undefined || (Array.isArray(d.allowedPlacements) && d.allowedPlacements.every(stringRecord))))) return false;
  return Array.isArray(value.parts) && value.parts.every((p: unknown) => record(p) && typeof p.id === 'string' && refShape(p.definition) && stringRecord(p.terminals) && record(p.parameters) && Object.values(p.parameters).every((n) => typeof n === 'number')) && Array.isArray(value.jumpers) && value.jumpers.every((j: unknown) => record(j) && typeof j.from === 'string' && typeof j.to === 'string') && (value.reference === null || typeof value.reference === 'string');
};
const canonical = (value: unknown): string => JSON.stringify(value, (_key, item: unknown) => record(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);

/** Owns a validated immutable board; snapshots are detached plain data. */
export class CircuitBoard {
  private constructor(private readonly data: BoardSnapshot) {}

  static create(layout: BoardLayout, definitions: readonly PartDefinition[]): Result<CircuitBoard> {
    return CircuitBoard.validate({ layout, definitions, parts: [], jumpers: [], reference: null });
  }

  /** Restore only against caller-supplied trusted layout and definition versions. */
  static fromSnapshot(snapshot: unknown, layout: BoardLayout, definitions: readonly PartDefinition[]): Result<CircuitBoard> {
    try {
      if (!dataTree(snapshot) || !snapshotShape(snapshot) || canonical(snapshot.layout) !== canonical(layout) || canonical(snapshot.definitions) !== canonical(definitions)) return fail('invalid-snapshot', 'Saved board data is malformed or does not match the trusted catalog.');
      const restored = CircuitBoard.validate(snapshot);
      return restored.ok ? restored : fail('invalid-snapshot', restored.error.message);
    } catch {
      return fail('invalid-snapshot', 'Saved board data could not be read.');
    }
  }

  /** Restore a versioned save only against trusted, caller-supplied catalog data. */
  static restore(saved: unknown, layout: BoardLayout, definitions: readonly PartDefinition[]): Result<CircuitBoard> {
    try {
      if (!dataTree(saved) || !record(saved) || !equalKeys(Object.keys(saved), ['schemaVersion', 'layout', 'parts', 'jumpers', 'reference']) || saved.schemaVersion !== 1 || !refShape(saved.layout) || canonical(saved.layout) !== canonical({ id: layout.id, version: layout.version }) || !Array.isArray(saved.parts)) return fail('invalid-snapshot', 'Saved board data is malformed or has an unknown layout version.');
      const parts: PartPlacement[] = [];
      for (const part of saved.parts as unknown[]) {
        if (!record(part) || !equalKeys(Object.keys(part), ['id', 'definition', 'model', 'terminals', 'parameters']) || typeof part.id !== 'string' || !refShape(part.definition) || !refShape(part.model) || !stringRecord(part.terminals) || !record(part.parameters) || !Object.values(part.parameters).every((n) => typeof n === 'number')) return fail('invalid-snapshot', 'Saved part data is malformed.');
        const definition = definitions.find((d) => canonical({ id: d.id, version: d.version }) === canonical(part.definition));
        if (!definition || canonical(definition.model) !== canonical(part.model)) return fail('invalid-snapshot', 'Saved part or model version is not trusted.');
        parts.push({ id: part.id, definition: { id: definition.id, version: definition.version }, terminals: part.terminals as Record<string, string>, parameters: part.parameters as Record<string, number> });
      }
      const snapshot: unknown = { layout, definitions, parts, jumpers: saved.jumpers, reference: saved.reference };
      return CircuitBoard.fromSnapshot(snapshot, layout, definitions);
    } catch {
      return fail('invalid-snapshot', 'Saved board data could not be read.');
    }
  }

  private static validate(snapshot: BoardSnapshot): Result<CircuitBoard> {
    const data = clone(snapshot);
    const { layout, definitions, parts, jumpers, reference } = data;
    if (!validRef(layout) || !Array.isArray(layout.holes) || layout.holes.length === 0 || layout.holes.some((h) => !validName(h)) || new Set(layout.holes).size !== layout.holes.length) return fail('invalid-layout', 'Layout must have a valid identity and unique named holes.');
    const holes = new Set(layout.holes);
    const grouped = new Set<string>();
    for (const group of layout.conductiveGroups) {
      if (!group.length || group.some((hole) => !holes.has(hole) || grouped.has(hole)) || new Set(group).size !== group.length) return fail('invalid-layout', 'Conductive groups must contain unique known holes.');
      group.forEach((hole) => grouped.add(hole));
    }
    const catalog = new Map<string, PartDefinition>();
    for (const definition of definitions) {
      if (!validRef(definition) || !validRef(definition.model) || catalog.has(key(definition)) || definition.terminals.length === 0 || definition.terminals.some((terminal) => !validName(terminal)) || new Set(definition.terminals).size !== definition.terminals.length) return fail('invalid-definition', 'Part definitions need unique identities, model references and terminals.');
      for (const [name, range] of Object.entries(definition.parameters)) {
        if (!validName(name) || !Number.isFinite(range.min) || !Number.isFinite(range.max) || range.min > range.max) return fail('invalid-definition', 'Parameter bounds must be finite and ordered.');
      }
      if (definition.allowedPlacements?.some((placement) => !equalKeys(Object.keys(placement), definition.terminals) || Object.values(placement).some((hole) => !holes.has(hole)) || new Set(Object.values(placement)).size !== definition.terminals.length)) return fail('invalid-definition', 'Allowed footprints must map each terminal to a distinct known hole.');
      catalog.set(key(definition), definition);
    }
    if (reference !== null && !holes.has(reference)) return fail('unknown-hole', 'Reference hole is not in the layout.');
    const occupied = new Set<string>();
    const ids = new Set<string>();
    for (const part of parts) {
      const definition = catalog.get(key(part.definition));
      if (!validName(part.id) || ids.has(part.id)) return fail('duplicate-part', 'Part identity must be unique and nonempty.');
      ids.add(part.id);
      if (!definition) return fail('unknown-definition', 'Part definition was not found.');
      const terminals = Object.keys(part.terminals);
      const positions = Object.values(part.terminals);
      if (!equalKeys(terminals, definition.terminals) || positions.some((hole) => !holes.has(hole)) || new Set(positions).size !== positions.length) return fail('invalid-placement', 'Each terminal must occupy a distinct known hole.');
      if (definition.allowedPlacements && !definition.allowedPlacements.some((candidate) => definition.terminals.every((terminal) => candidate[terminal] === part.terminals[terminal]))) return fail('invalid-placement', 'Placement does not match the part footprint.');
      if (!equalKeys(Object.keys(part.parameters), Object.keys(definition.parameters))) return fail('invalid-parameter', 'Parameters must match the definition.');
      for (const [name, range] of Object.entries(definition.parameters)) {
        const value = part.parameters[name];
        if (value === undefined || !Number.isFinite(value) || value < range.min || value > range.max) return fail('invalid-parameter', `Parameter ${name} is outside its finite range.`);
      }
      if (positions.some((hole) => occupied.has(hole))) return fail('occupied-hole', 'A socket already has an inserted terminal or jumper.');
      positions.forEach((hole) => occupied.add(hole));
    }
    const pairs = new Set<string>();
    for (const jumper of jumpers) {
      if (!holes.has(jumper.from) || !holes.has(jumper.to) || jumper.from === jumper.to) return fail('invalid-jumper', 'A jumper needs two distinct known holes.');
      const pair = JSON.stringify([jumper.from, jumper.to].sort());
      if (pairs.has(pair)) return fail('duplicate-jumper', 'A jumper already joins these holes.');
      pairs.add(pair);
      if (occupied.has(jumper.from) || occupied.has(jumper.to)) return fail('occupied-hole', 'A socket already has an inserted terminal or jumper.');
      occupied.add(jumper.from); occupied.add(jumper.to);
    }
    return { ok: true, value: new CircuitBoard(data) };
  }

  snapshot(): BoardSnapshot { return clone(this.data); }

  serialize(): SavedBoard {
    const definitions = new Map(this.data.definitions.map((definition) => [key(definition), definition]));
    return clone({
      schemaVersion: 1 as const, layout: { id: this.data.layout.id, version: this.data.layout.version },
      parts: this.data.parts.map((part) => {
        const definition = definitions.get(key(part.definition));
        if (!definition) throw new Error('Validated board references an unknown definition.');
        return { ...part, model: definition.model };
      }),
      jumpers: this.data.jumpers, reference: this.data.reference,
    });
  }

  placePart(part: PartPlacement): Result<CircuitBoard> { return this.replace({ ...this.data, parts: [...this.data.parts, part] }); }
  movePart(id: string, terminals: Readonly<Record<string, string>>): Result<CircuitBoard> {
    if (!this.data.parts.some((part) => part.id === id)) return fail('unknown-part', 'Part was not found.');
    return this.replace({ ...this.data, parts: this.data.parts.map((part) => part.id === id ? { ...part, terminals } : part) });
  }
  removePart(id: string): Result<CircuitBoard> {
    if (!this.data.parts.some((part) => part.id === id)) return fail('unknown-part', 'Part was not found.');
    return this.replace({ ...this.data, parts: this.data.parts.filter((part) => part.id !== id) });
  }
  setParameters(id: string, parameters: Readonly<Record<string, number>>): Result<CircuitBoard> {
    if (!this.data.parts.some((part) => part.id === id)) return fail('unknown-part', 'Part was not found.');
    return this.replace({ ...this.data, parts: this.data.parts.map((part) => part.id === id ? { ...part, parameters } : part) });
  }
  connect(from: string, to: string): Result<CircuitBoard> { return this.replace({ ...this.data, jumpers: [...this.data.jumpers, { from, to }] }); }
  disconnect(from: string, to: string): Result<CircuitBoard> {
    if (!this.data.jumpers.some((j) => (j.from === from && j.to === to) || (j.from === to && j.to === from))) return fail('unknown-jumper', 'Jumper was not found.');
    return this.replace({ ...this.data, jumpers: this.data.jumpers.filter((j) => !((j.from === from && j.to === to) || (j.from === to && j.to === from))) });
  }
  setReference(hole: string | null): Result<CircuitBoard> { return this.replace({ ...this.data, reference: hole }); }
  private replace(snapshot: BoardSnapshot): Result<CircuitBoard> { return CircuitBoard.validate(snapshot); }
}
