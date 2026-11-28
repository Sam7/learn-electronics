import type { PreparedOperatingPoint } from '../domain/circuit';
import type { OperatingPointReadings } from './measurement';
export { assessResistorRatings, voltageBetween } from './measurement';
export type { AcceptedRun, OperatingPointReadings, ResistorRatingAssessment } from './measurement';

export interface SimulationRequest {
  readonly circuit: PreparedOperatingPoint;
  readonly requestId: string;
  readonly revision: number;
  readonly scenario: string;
}
export type SimulationOutcome =
  | { readonly status: 'succeeded'; readonly requestId: string; readonly revision: number; readonly scenario: string; readonly value: OperatingPointReadings }
  | { readonly status: 'failed'; readonly requestId: string; readonly revision: number; readonly scenario: string; readonly error: { readonly code: string; readonly message: string } };
export interface Simulator { solve(request: SimulationRequest, signal?: AbortSignal): Promise<SimulationOutcome> }

/** The application must call this before publishing an asynchronous result. */
export function isCurrentSimulation(outcome: SimulationOutcome, current: Pick<SimulationRequest, 'requestId' | 'revision' | 'scenario'>): boolean {
  return outcome.requestId === current.requestId && outcome.revision === current.revision && outcome.scenario === current.scenario;
}

/** Discards a result when a newer request or board change invalidates its ownership. */
export class SimulationSession implements Simulator {
  private generation = 0;
  constructor(private readonly simulator: Simulator) {}
  invalidate(): void { this.generation += 1; }
  async solve(request: SimulationRequest, signal?: AbortSignal): Promise<SimulationOutcome> {
    const generation = ++this.generation;
    const outcome = await this.simulator.solve(request, signal);
    if (generation !== this.generation || !isCurrentSimulation(outcome, request)) {
      return { status: 'failed', requestId: request.requestId, revision: request.revision, scenario: request.scenario, error: { code: 'stale-request', message: 'This result is no longer current.' } };
    }
    return outcome;
  }
}
