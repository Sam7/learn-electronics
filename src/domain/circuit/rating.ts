import type { OperatingPointModel } from './operating-point-models';

/** Compare solved absorbed power with the model's condition-specific rating. */
export function assessPowerRating(model: OperatingPointModel, firstVolts: number | undefined, secondVolts: number | undefined, amps: number | undefined) {
  if (model.kind !== 'resistor' || !model.powerRating) return { status: 'unrated' as const };
  if (firstVolts === undefined || secondVolts === undefined || amps === undefined || ![firstVolts, secondVolts, amps].every(Number.isFinite)) return { status: 'unavailable' as const };
  const watts = (firstVolts - secondVolts) * amps;
  if (!Number.isFinite(watts)) return { status: 'unavailable' as const };
  return { status: watts > model.powerRating.watts ? 'above' as const : 'within' as const, watts, limitWatts: model.powerRating.watts, condition: model.powerRating.condition, source: model.powerRating.source };
}
