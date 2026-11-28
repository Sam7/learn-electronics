import type { BoardSnapshot } from './types';

export interface Net { readonly id: string; readonly holes: readonly string[] }
export interface BoardConnectivity {
  readonly nets: readonly Net[];
  readonly referenceNet: string | null;
  holeNet(hole: string): string | undefined;
  terminalNet(partId: string, terminal: string): string | undefined;
  sameNet(first: string, second: string): boolean;
}

/** Derives permanent board nets from a validated snapshot; does not solve a circuit. */
export function inspectConnectivity(snapshot: BoardSnapshot): BoardConnectivity {
  const parent = new Map(snapshot.layout.holes.map((hole) => [hole, hole]));
  const root = (hole: string): string => {
    const next = parent.get(hole);
    if (next === undefined) throw new Error(`Unknown hole ${hole}`);
    if (next === hole) return hole;
    const result = root(next); parent.set(hole, result); return result;
  };
  const union = (a: string, b: string) => {
    const left = root(a), right = root(b);
    if (left !== right) parent.set(left < right ? right : left, left < right ? left : right);
  };
  for (const group of snapshot.layout.conductiveGroups) {
    const first = group[0];
    if (first !== undefined) for (const hole of group.slice(1)) union(first, hole);
  }
  for (const jumper of snapshot.jumpers) union(jumper.from, jumper.to);
  const groups = new Map<string, string[]>();
  for (const hole of [...snapshot.layout.holes].sort()) {
    const id = root(hole);
    const group = groups.get(id) ?? [];
    group.push(hole); groups.set(id, group);
  }
  const nets = [...groups.values()].sort((a, b) => a[0]!.localeCompare(b[0]!)).map((holes, i) => ({ id: `net-${i + 1}`, holes }));
  const byHole = new Map(nets.flatMap((net) => net.holes.map((hole) => [hole, net.id] as const)));
  const terminals = new Map(snapshot.parts.map((part) => [part.id, new Map(Object.entries(part.terminals).map(([terminal, hole]) => [terminal, byHole.get(hole)]))]));
  return {
    nets,
    referenceNet: snapshot.reference === null ? null : byHole.get(snapshot.reference) ?? null,
    holeNet: (hole) => byHole.get(hole),
    terminalNet: (partId, terminal) => terminals.get(partId)?.get(terminal),
    sameNet: (a, b) => byHole.has(a) && byHole.get(a) === byHole.get(b),
  };
}
