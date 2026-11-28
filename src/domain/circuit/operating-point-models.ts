import type { VersionRef } from './types';

interface ParameterRange {
  readonly min: number;
  readonly max: number;
}

export interface DiodeJunction {
  readonly saturationCurrentAmps: number;
  readonly emissionCoefficient: number;
  readonly seriesResistanceOhms: number;
  readonly breakdownVoltageVolts: number;
  readonly breakdownCurrentAmps: number;
}

interface ModelDescription extends VersionRef {
  readonly terminals: readonly [string, string];
  readonly provenance: string;
  readonly limitations: string;
}

export type OperatingPointModel = ModelDescription & (
  | { readonly kind: 'resistor'; readonly resistanceOhms: ParameterRange; readonly powerRating?: { readonly watts: number; readonly condition: string; readonly source: string } }
  | { readonly kind: 'dc-voltage-source'; readonly voltageVolts: ParameterRange }
  | { readonly kind: 'generic-diode'; readonly junction: DiodeJunction }
  | { readonly kind: 'ideal-switch' }
  | { readonly kind: 'ideal-ammeter' }
);

export interface OperatingPointCatalog {
  readonly revision: string;
  readonly models: readonly OperatingPointModel[];
}

const terminalOrder = {
  resistor: Object.freeze(['a', 'b'] as const),
  'dc-voltage-source': Object.freeze(['positive', 'negative'] as const),
  'generic-diode': Object.freeze(['anode', 'cathode'] as const),
  'ideal-switch': Object.freeze(['a', 'b'] as const),
  'ideal-ammeter': Object.freeze(['red', 'black'] as const),
};

const models = [
  Object.freeze({
    id: 'ideal-r', version: 1, kind: 'resistor', terminals: terminalOrder.resistor,
    resistanceOhms: Object.freeze({ min: 1, max: 1e9 }),
    provenance: 'Electronics Steps ideal linear resistor',
    limitations: 'Constant resistance. No physical power rating, temperature dependence or damage model.',
  }),
  Object.freeze({
    id: 'mrs16-51r1', version: 1, kind: 'resistor', terminals: terminalOrder.resistor,
    resistanceOhms: Object.freeze({ min: 51.1, max: 51.1 }),
    powerRating: Object.freeze({ watts: 0.4, condition: 'P70; permitted film temperature must not be exceeded', source: 'Vishay BCcomponents MRS16/MRS25, document 28724, revision 2016-03-07, pages 1–2: https://www.vishay.com/docs/28724/mrs16m25.pdf' }),
    provenance: 'Vishay MRS16 51.1 Ω nominal, ±1%, ±50 ppm/K',
    limitations: 'Ideal nominal resistance; no tolerance, temperature or thermal damage simulation.',
  }),
  Object.freeze({
    id: 'ideal-ammeter', version: 1, kind: 'ideal-ammeter', terminals: terminalOrder['ideal-ammeter'],
    provenance: 'Electronics Steps ideal zero-burden ammeter',
    limitations: 'Zero resistance and burden voltage; current is positive into red.',
  }),
  Object.freeze({
    id: 'ideal-vdc', version: 1, kind: 'dc-voltage-source', terminals: terminalOrder['dc-voltage-source'],
    voltageVolts: Object.freeze({ min: -24, max: 24 }),
    provenance: 'Electronics Steps ideal DC source',
    limitations: 'Fixed voltage. No internal resistance, current limit or battery discharge model.',
  }),
  Object.freeze({
    id: 'generic-diode', version: 1, kind: 'generic-diode', terminals: terminalOrder['generic-diode'],
    junction: Object.freeze({
      saturationCurrentAmps: 1e-20,
      emissionCoefficient: 2,
      seriesResistanceOhms: 2,
      breakdownVoltageVolts: 6,
      breakdownCurrentAmps: 1e-6,
    }),
    provenance: 'Electronics Steps generic diode from the E-002 solver spike',
    limitations: 'Teaching model. Breakdown parameter is not a physical rating. No manufacturer calibration or optical output.',
  }),
  Object.freeze({
    id: 'ideal-switch', version: 1, kind: 'ideal-switch', terminals: terminalOrder['ideal-switch'],
    provenance: 'Electronics Steps ideal contact',
    limitations: 'Open disconnects and closed merges terminal nets. Switch branch current is unavailable.',
  }),
] satisfies OperatingPointModel[];

export const operatingPointCatalog: OperatingPointCatalog = Object.freeze({
  revision: 'educational-dc-v1',
  models: Object.freeze(models),
});

const hasText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const positiveFinite = (value: number) => Number.isFinite(value) && value > 0;

function validRange(range: ParameterRange): boolean {
  return Number.isFinite(range?.min) && Number.isFinite(range.max) && range.min <= range.max;
}

function validDiode(junction: DiodeJunction): boolean {
  if (!junction) return false;
  const positive = [
    junction.saturationCurrentAmps, junction.emissionCoefficient,
    junction.breakdownVoltageVolts, junction.breakdownCurrentAmps,
  ];
  return positive.every(positiveFinite) && Number.isFinite(junction.seriesResistanceOhms) && junction.seriesResistanceOhms >= 0;
}

function modelProblem(model: OperatingPointModel): string | undefined {
  if (!Object.hasOwn(terminalOrder, model.kind)) return 'Unsupported operating point model kind.';
  const [first, second] = terminalOrder[model.kind];
  if (!Array.isArray(model.terminals) || model.terminals.length !== 2 || model.terminals[0] !== first || model.terminals[1] !== second) {
    return `Expected terminal order ${first}, ${second}.`;
  }
  if (!hasText(model.provenance) || !hasText(model.limitations)) return 'Model provenance and limitations are required.';
  switch (model.kind) {
    case 'resistor':
      if (!validRange(model.resistanceOhms) || model.resistanceOhms.min <= 0) return 'Resistance bounds must be finite, ordered and positive.';
      if (model.powerRating && (!positiveFinite(model.powerRating.watts) || !hasText(model.powerRating.condition) || !hasText(model.powerRating.source))) return 'Power rating must have positive finite watts, condition and source.';
      return undefined;
    case 'dc-voltage-source':
      return validRange(model.voltageVolts) ? undefined : 'Voltage bounds must be finite and ordered.';
    case 'generic-diode':
      return validDiode(model.junction) ? undefined : 'The diode junction requires finite, physically valid parameters.';
    case 'ideal-switch':
    case 'ideal-ammeter':
      return undefined;
  }
}

export function findCatalogProblem(catalog: OperatingPointCatalog): string | undefined {
  if (!catalog || !hasText(catalog.revision) || !Array.isArray(catalog.models)) {
    return 'An operating point catalog requires a revision and model list.';
  }
  const identities = new Set<string>();
  for (const model of catalog.models) {
    if (!model || !hasText(model.id) || !Number.isSafeInteger(model.version) || model.version < 1) {
      return 'Model IDs must be nonblank and versions must be positive integers.';
    }
    const identity = JSON.stringify([model.id, model.version]);
    if (identities.has(identity)) return `Duplicate model ${model.id}@${model.version}.`;
    identities.add(identity);
    const problem = modelProblem(model);
    if (problem) return `Model ${model.id}@${model.version}. ${problem}`;
  }
  return undefined;
}
