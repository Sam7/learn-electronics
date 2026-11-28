import { inspectConnectivity } from './connectivity';
import type { BoardConnectivity } from './connectivity';
import type { CircuitBoard } from './board';
import type { VersionRef } from './types';

export interface CircuitElement {
  readonly partId: string;
  readonly definition: VersionRef;
  readonly model: VersionRef;
  readonly parameters: Readonly<Record<string, number>>;
  readonly terminals: readonly { readonly name: string; readonly net: string }[];
}
export interface CompiledCircuit {
  readonly elements: readonly CircuitElement[];
  readonly referenceNet: string | null;
  readonly connectivity: BoardConnectivity;
}

/** Projects a validated board to ordered element terminals and physical net mappings. */
export function compileCircuit(board: CircuitBoard): CompiledCircuit {
  const snapshot = board.snapshot();
  const connectivity = inspectConnectivity(snapshot);
  const definitions = new Map(snapshot.definitions.map((d) => [JSON.stringify([d.id, d.version]), d]));
  const elements = snapshot.parts.map((part): CircuitElement => {
    const definition = definitions.get(JSON.stringify([part.definition.id, part.definition.version]));
    if (!definition) throw new Error('Validated board references an unknown definition.');
    return {
      partId: part.id, definition: part.definition, model: definition.model, parameters: part.parameters,
      terminals: definition.terminals.map((name) => {
        const net = connectivity.terminalNet(part.id, name);
        if (net === undefined) throw new Error('Validated board has an unmapped terminal.');
        return { name, net };
      }),
    };
  }).sort((a, b) => a.partId.localeCompare(b.partId));
  return { elements, referenceNet: connectivity.referenceNet, connectivity };
}

/** Compares corresponding identified elements and terminal/reference net partitions. */
export function equivalentCircuits(left: CompiledCircuit, right: CompiledCircuit): boolean {
  const signature = (circuit: CompiledCircuit): string => {
    const ids = new Map<string, number>();
    const net = (id: string) => {
      if (!ids.has(id)) ids.set(id, ids.size);
      return ids.get(id);
    };
    const elements = [...circuit.elements].sort((a, b) => a.partId.localeCompare(b.partId)).map((element) => ({
      partId: element.partId,
      definition: [element.definition.id, element.definition.version],
      model: [element.model.id, element.model.version],
      parameters: Object.entries(element.parameters).sort(([a], [b]) => a.localeCompare(b)),
      terminals: element.terminals.map((terminal) => [terminal.name, net(terminal.net)]),
    }));
    return JSON.stringify({ elements, reference: circuit.referenceNet === null ? null : net(circuit.referenceNet) });
  };
  return signature(left) === signature(right);
}
