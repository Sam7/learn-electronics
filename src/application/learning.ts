import { compileCircuit, prepareOperatingPoint } from '../domain/circuit';
import type { CircuitBoard, OperatingPointCatalog } from '../domain/circuit';
import type { Evidence, Lesson } from '../domain/learning';
import { validLesson } from '../domain/learning';
import type { Simulator } from './port';

export async function assessScenarios(board: CircuitBoard, revision: number, lesson: Lesson, simulator: Simulator, signal: AbortSignal | undefined, catalog: OperatingPointCatalog): Promise<{ status: 'available'; evidence: Evidence } | { status: 'unavailable' }> {
  if (!validLesson(lesson)) return { status:'unavailable' };
  const snapshot = board.snapshot();
  for (const role of lesson.roles) {
    const part = snapshot.parts.find(item => item.id === role.partId);
    if (!part || !snapshot.definitions.some(def => def.id === part.definition.id && def.version === part.definition.version && def.model.id === role.model.id && def.model.version === role.model.version)) return { status:'unavailable' };
  }
  const evidence: Record<string, Record<string, number | undefined>> = Object.create(null);
  for (const scenario of lesson.scenarios) {
    if (signal?.aborted) return { status:'unavailable' };
    let clone = board;
    for (const edit of scenario.edits) {
      const role = lesson.roles.find(item => item.id === edit.role)!;
      const part = clone.snapshot().parts.find(item => item.id === role.partId)!;
      if (!Object.hasOwn(part.parameters, edit.parameter)) return { status:'unavailable' };
      const changed = clone.setParameters(role.partId, { ...part.parameters, [edit.parameter]: edit.value });
      if (!changed.ok) return { status:'unavailable' };
      clone = changed.value;
    }
    const prepared = prepareOperatingPoint(compileCircuit(clone), catalog);
    if (!prepared.ok) return { status:'unavailable' };
    const requestId = `assessment-${revision}-${scenario.id}`;
    const outcome = await simulator.solve({ circuit:prepared.value, revision, requestId, scenario:scenario.id }, signal);
    if (signal?.aborted || outcome.status !== 'succeeded' || outcome.requestId !== requestId || outcome.revision !== revision || outcome.scenario !== scenario.id) return { status:'unavailable' };
    const readings: Record<string, number | undefined> = Object.create(null);
    for (const role of lesson.roles) {
      const amps = Object.hasOwn(outcome.value.currents, role.partId) ? outcome.value.currents[role.partId] : undefined;
      readings[role.id] = amps !== undefined && Number.isFinite(amps) ? amps : undefined;
    }
    evidence[scenario.id] = readings;
  }
  return { status:'available', evidence };
}
