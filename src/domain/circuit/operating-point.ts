import type { CircuitElement, CompiledCircuit } from './compiler';
import { NetGroups } from './net-groups';
import { findCatalogProblem } from './operating-point-models';
import type { DiodeJunction, OperatingPointCatalog, OperatingPointModel } from './operating-point-models';
import type { CircuitError, VersionRef } from './types';

export interface PreparedTerminal {
  readonly name: string;
  readonly net: string;
}

interface PreparedBranch {
  readonly partId: string;
  readonly model: VersionRef;
  readonly terminals: readonly [PreparedTerminal, PreparedTerminal];
}

export type OperatingPointElement = PreparedBranch & (
  | { readonly kind: 'resistor'; readonly resistanceOhms: number }
  | { readonly kind: 'dc-voltage-source'; readonly voltageVolts: number }
  | { readonly kind: 'generic-diode'; readonly junction: DiodeJunction }
);

export interface PreparedSwitch extends PreparedBranch {
  readonly kind: 'ideal-switch';
  readonly state: 'open' | 'closed';
}

export interface PreparedOperatingPoint {
  readonly catalogRevision: string;
  readonly referenceNet: string | null;
  /** Projected nets that belong to an effective element or were designated as the reference. */
  readonly activeNets: readonly string[];
  readonly netByPhysicalNet: ReadonlyMap<string, string>;
  readonly elements: readonly OperatingPointElement[];
  /** Terminal voltage mapping only. An ideal switch has no independent solver branch. */
  readonly switches: readonly PreparedSwitch[];
}

export type OperatingPointErrorCode =
  | 'invalid-catalog'
  | 'unknown-model'
  | 'invalid-compiled-circuit'
  | 'invalid-terminals'
  | 'invalid-parameters'
  | 'missing-reference'
  | 'floating-island'
  | 'shorted-voltage-source'
  | 'indeterminate-voltage-source-current'
  | 'conflicting-voltage-sources';

export interface OperatingPointError extends CircuitError {
  readonly code: OperatingPointErrorCode;
  readonly partIds: readonly string[];
}

interface RejectedPreparation {
  readonly ok: false;
  readonly error: OperatingPointError;
}

export type OperatingPointPreparation =
  | { readonly ok: true; readonly value: PreparedOperatingPoint }
  | RejectedPreparation;

type ValidatedBranch = OperatingPointElement | PreparedSwitch;

function reject(code: OperatingPointErrorCode, message: string, partIds: readonly string[]): RejectedPreparation {
  return { ok: false, error: { code, message, partIds } };
}

function rangedParameter(
  parameters: CircuitElement['parameters'], name: string, range: { readonly min: number; readonly max: number },
): number | undefined {
  if (Object.keys(parameters).length !== 1 || !Object.hasOwn(parameters, name)) return undefined;
  const value = parameters[name];
  return value !== undefined && Number.isFinite(value) && value >= range.min && value <= range.max ? value : undefined;
}

function readModel(element: CircuitElement, model: OperatingPointModel, terminals: PreparedBranch['terminals']): ValidatedBranch | undefined {
  const branch = { partId: element.partId, model: { id: model.id, version: model.version }, terminals };
  const parameters = element.parameters;
  switch (model.kind) {
    case 'resistor': {
      const resistanceOhms = rangedParameter(parameters, 'resistanceOhms', model.resistanceOhms);
      return resistanceOhms === undefined ? undefined : { ...branch, kind: model.kind, resistanceOhms };
    }
    case 'dc-voltage-source': {
      const voltageVolts = rangedParameter(parameters, 'voltageVolts', model.voltageVolts);
      return voltageVolts === undefined ? undefined : { ...branch, kind: model.kind, voltageVolts };
    }
    case 'generic-diode':
      return Object.keys(parameters).length === 0 ? { ...branch, kind: model.kind, junction: { ...model.junction } } : undefined;
    case 'ideal-switch': {
      const setting = rangedParameter(parameters, 'closed', { min: 0, max: 1 });
      if (setting !== 0 && setting !== 1) return undefined;
      return { ...branch, kind: model.kind, state: setting === 1 ? 'closed' : 'open' };
    }
    case 'ideal-ammeter':
      return Object.keys(parameters).length === 0 ? { ...branch, kind: 'dc-voltage-source', voltageVolts: 0 } : undefined;
  }
}

function validateBranch(element: CircuitElement, catalog: OperatingPointCatalog, nets: ReadonlySet<string>) {
  const partIds = [element.partId];
  const model = catalog.models.find(entry => entry.id === element.model.id && entry.version === element.model.version);
  if (!model) return reject('unknown-model', 'This part model revision is unavailable for an operating point.', partIds);

  const [first, second] = element.terminals;
  if (!first || !second || element.terminals.length !== 2 || first.name !== model.terminals[0] || second.name !== model.terminals[1]) {
    return reject('invalid-terminals', 'This part does not have the terminal names and order required by its model.', partIds);
  }
  if (!nets.has(first.net) || !nets.has(second.net)) {
    return reject('invalid-compiled-circuit', 'This part refers to an unknown board net.', partIds);
  }

  const branch = readModel(element, model, [{ ...first }, { ...second }]);
  if (!branch) return reject('invalid-parameters', 'This part has settings outside the values supported by its model.', partIds);
  return { ok: true as const, value: branch };
}

function sourceConstraintError(elements: readonly OperatingPointElement[]): RejectedPreparation | undefined {
  const constraints = new Map<string, { voltage: number; partIds: string[]; conflicts: boolean }>();
  for (const element of elements) {
    if (element.kind !== 'dc-voltage-source') continue;
    const [positiveTerminal, negativeTerminal] = element.terminals;
    const positive = positiveTerminal.net;
    const negative = negativeTerminal.net;
    if (positive === negative) {
      return element.voltageVolts === 0
        ? reject('indeterminate-voltage-source-current', 'Both terminals of this zero-volt source share a net, leaving its current indeterminate.', [element.partId])
        : reject('shorted-voltage-source', 'The same net connects both terminals of this ideal source.', [element.partId]);
    }
    const inOrder = positive < negative;
    const key = JSON.stringify(inOrder ? [positive, negative] : [negative, positive]);
    const voltage = inOrder ? element.voltageVolts : -element.voltageVolts;
    const prior = constraints.get(key);
    if (!prior) constraints.set(key, { voltage, partIds: [element.partId], conflicts: false });
    else {
      prior.partIds.push(element.partId);
      if (prior.voltage !== voltage) prior.conflicts = true;
    }
  }
  const conflicting = [...constraints.values()].find(constraint => constraint.conflicts);
  if (conflicting) return reject('conflicting-voltage-sources', 'These parallel ideal sources impose different voltages across the same nets.', conflicting.partIds);
  const redundant = [...constraints.values()].find(constraint => constraint.partIds.length > 1);
  if (redundant) return reject('indeterminate-voltage-source-current', 'These parallel ideal sources impose the same voltage and have indeterminate individual currents.', redundant.partIds);
  return undefined;
}

function floatingParts(elements: readonly OperatingPointElement[], activeNets: ReadonlySet<string>, referenceNet: string): string[] {
  const paths = new NetGroups(activeNets);
  for (const element of elements) paths.join(element.terminals[0].net, element.terminals[1].net);
  const referenced = paths.representative(referenceNet);
  return elements.filter(element => paths.representative(element.terminals[0].net) !== referenced).map(element => element.partId);
}

/** Validates supported models and projects a physical circuit for a DC operating point. */
export function prepareOperatingPoint(compiled: CompiledCircuit, catalog: OperatingPointCatalog): OperatingPointPreparation {
  const catalogProblem = findCatalogProblem(catalog);
  if (catalogProblem) return reject('invalid-catalog', catalogProblem, []);

  const physicalNets = new Set(compiled.connectivity.nets.map(net => net.id));
  if (compiled.referenceNet !== null && !physicalNets.has(compiled.referenceNet)) {
    return reject('invalid-compiled-circuit', 'The selected reference does not map to a board net.', []);
  }

  const contacts = new NetGroups(physicalNets);
  const branches: ValidatedBranch[] = [];
  for (const element of compiled.elements) {
    const validated = validateBranch(element, catalog, physicalNets);
    if (!validated.ok) return validated;
    const branch = validated.value;
    branches.push(branch);
    if (branch.kind === 'ideal-switch' && branch.state === 'closed') {
      contacts.join(branch.terminals[0].net, branch.terminals[1].net);
    }
  }

  const netByPhysicalNet = new Map(Array.from(physicalNets, net => [net, contacts.representative(net)]));
  const referenceNet = compiled.referenceNet === null ? null : contacts.representative(compiled.referenceNet);
  const activeNets = new Set<string>();
  if (referenceNet !== null) activeNets.add(referenceNet);
  const elements: OperatingPointElement[] = [];
  const switches: PreparedSwitch[] = [];
  const projectTerminal = (terminal: PreparedTerminal) => ({ ...terminal, net: contacts.representative(terminal.net) });
  for (const branch of branches) {
    const terminals = [projectTerminal(branch.terminals[0]), projectTerminal(branch.terminals[1])] as const;
    if (branch.kind === 'ideal-switch') switches.push({ ...branch, terminals });
    else {
      elements.push({ ...branch, terminals });
      activeNets.add(terminals[0].net);
      activeNets.add(terminals[1].net);
    }
  }

  const sourceError = sourceConstraintError(elements);
  if (sourceError) return sourceError;
  if (referenceNet === null && elements.length > 0) {
    return reject('missing-reference', 'Select a reference on a net connected to the circuit.', elements.map(element => element.partId));
  }
  if (referenceNet !== null) {
    const isolated = floatingParts(elements, activeNets, referenceNet);
    if (isolated.length > 0) return reject('floating-island', 'These parts have no DC path to the selected reference.', isolated);
  }

  return { ok: true, value: { catalogRevision: catalog.revision, referenceNet, activeNets: [...activeNets], netByPhysicalNet, elements, switches } };
}
