import { assessPowerRating } from '../domain/circuit';
import type { CompiledCircuit, OperatingPointCatalog, PreparedOperatingPoint } from '../domain/circuit';
export interface OperatingPointReadings {
  readonly engineRevision: string;
  readonly catalogRevision: string;
  /** Projected net potentials in volts relative to the selected reference. */
  readonly voltages: Readonly<Record<string, number>>;
  /** Amperes entering each part's first named terminal. Switches are unavailable. */
  readonly currents: Readonly<Record<string, number>>;
  readonly unavailableCurrents: readonly string[];
}
export interface AcceptedRun { readonly compiled: CompiledCircuit; readonly prepared: PreparedOperatingPoint; readonly readings: OperatingPointReadings }
export type ResistorRatingAssessment = { readonly partId: string } & ReturnType<typeof assessPowerRating>;
/** Evaluate every prepared resistor against the catalog used for that run. */
export function assessResistorRatings(prepared: PreparedOperatingPoint, readings: OperatingPointReadings, catalog: OperatingPointCatalog): ResistorRatingAssessment[] {
  return prepared.elements.filter(element => element.kind === 'resistor').map(element => {
    const model = catalog.models.find(item => item.id === element.model.id && item.version === element.model.version && item.kind === 'resistor');
    if (!model) return { partId: element.partId, status: 'unavailable' as const };
    const rating = assessPowerRating(model, readings.voltages[element.terminals[0].net], readings.voltages[element.terminals[1].net], readings.currents[element.partId]);
    return { partId: element.partId, ...rating };
  });
}
export function voltageBetween(run: AcceptedRun, red: string, black: string): { ok: true; volts: number } | { ok: false; reason: 'unknown-hole' | 'unobserved-net' } {
  const redPhysical = run.compiled.connectivity.holeNet(red);
  const blackPhysical = run.compiled.connectivity.holeNet(black);
  if (!redPhysical || !blackPhysical) return { ok: false, reason: 'unknown-hole' };
  const redNet = run.prepared.netByPhysicalNet.get(redPhysical);
  const blackNet = run.prepared.netByPhysicalNet.get(blackPhysical);
  const rv = redNet === undefined ? undefined : run.readings.voltages[redNet];
  const bv = blackNet === undefined ? undefined : run.readings.voltages[blackNet];
  if (rv === undefined || bv === undefined || !Number.isFinite(rv) || !Number.isFinite(bv)) return { ok: false, reason: 'unobserved-net' };
  return { ok: true, volts: rv - bv };
}
