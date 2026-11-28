import type { PreparedOperatingPoint } from '../domain/circuit';
import type { OperatingPointReadings } from './measurement';
export interface SimulationRequest { readonly circuit: PreparedOperatingPoint; readonly requestId: string; readonly revision: number; readonly scenario: string }
export type SimulationOutcome =
  | { readonly status: 'succeeded'; readonly requestId: string; readonly revision: number; readonly scenario: string; readonly value: OperatingPointReadings }
  | { readonly status: 'failed'; readonly requestId: string; readonly revision: number; readonly scenario: string; readonly error: { readonly code: string; readonly message: string } };
export interface Simulator { solve(request: SimulationRequest, signal?: AbortSignal): Promise<SimulationOutcome> }
