import { NgspiceAdapter } from './ngspice/adapter';

/** The worker uses the pinned development engine; production redistribution remains gated. */
export function createNgspiceAdapter(): NgspiceAdapter {
  return new NgspiceAdapter(() => new Worker(new URL('./ngspice/worker.ts', import.meta.url), { type: 'module' }));
}
export { NgspiceAdapter } from './ngspice/adapter';
export { loadProgress, saveProgress, browserProgress } from './progress';
