export interface Choice { readonly id: string; readonly label: string }
export interface Role { readonly id: string; readonly partId: string; readonly model: { readonly id: string; readonly version: number } }
export interface Scenario { readonly id: string; readonly edits: readonly { readonly role: string; readonly parameter: string; readonly value: number }[] }
export interface Assertion { readonly scenario: string; readonly role: string; readonly quantity: 'current'; readonly direction: 'signed' | 'magnitude'; readonly min: number; readonly max: number }
export type Activity =
  | { readonly kind: 'instruction'; readonly id: string; readonly prompt: string }
  | { readonly kind: 'prediction'; readonly id: string; readonly prompt: string; readonly choices: readonly Choice[]; readonly correct: string }
  | { readonly kind: 'observe'; readonly id: string; readonly prompt: string; readonly assertions: readonly Assertion[] }
  | { readonly kind: 'diagnosis'; readonly id: string; readonly prompt: string; readonly choices: readonly Choice[]; readonly correct: string }
  | { readonly kind: 'repair'; readonly id: string; readonly prompt: string; readonly assertions: readonly Assertion[] };
export interface Lesson { readonly id: string; readonly version: number; readonly title: string; readonly objective: string; readonly prerequisites: readonly { readonly id: string; readonly version: number }[]; readonly hint: string; readonly roles: readonly Role[]; readonly scenarios: readonly Scenario[]; readonly activities: readonly Activity[] }
export type Evidence = Readonly<Record<string, Readonly<Record<string, number | undefined>> | undefined>>;
export interface Attempt { readonly prediction: string | null; readonly diagnosis: string | null }
export interface Progress { readonly schemaVersion: 1; readonly completed: readonly { readonly id: string; readonly version: number }[]; readonly stages?: readonly { readonly id: string; readonly version: number }[] }
export interface Stage { readonly id: string; readonly version: number; readonly lessons: readonly { readonly id: string; readonly version: number }[]; readonly gate: { readonly id: string; readonly version: number }; readonly transfer: readonly Assertion[] }
export type Observation = { readonly status: 'met'; readonly evidence: Evidence } | { readonly status: 'not-met' | 'unavailable' };
export interface SubmissionEvidence { readonly phase: 'fault' | 'repair' | 'transfer'; readonly revision: number; readonly evidence: Evidence }
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const version = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;
export function validLesson(lesson: Lesson): boolean {
  if (!lesson || !text(lesson.id) || !version(lesson.version) || !text(lesson.title) || !text(lesson.objective) || !text(lesson.hint)) return false;
  if (!Array.isArray(lesson.prerequisites) || !lesson.prerequisites.every(item => text(item.id) && version(item.version))) return false;
  if (!Array.isArray(lesson.roles) || !lesson.roles.length || !lesson.roles.every(role => text(role.id) && text(role.partId) && text(role.model?.id) && version(role.model.version))) return false;
  const roles = new Set(lesson.roles.map(role => role.id));
  if (roles.size !== lesson.roles.length || new Set(lesson.roles.map(role => role.partId)).size !== lesson.roles.length) return false;
  if (!Array.isArray(lesson.scenarios) || !lesson.scenarios.length || !lesson.scenarios.every(s => text(s.id) && Array.isArray(s.edits) && s.edits.every((e: Scenario["edits"][number]) => roles.has(e.role) && text(e.parameter) && Number.isFinite(e.value)))) return false;
  const scenarios = new Set(lesson.scenarios.map(s => s.id));
  if (scenarios.size !== lesson.scenarios.length || !Array.isArray(lesson.activities) || !['prediction,observe,diagnosis,repair', 'observe'].includes(lesson.activities.filter(a => a.kind !== 'instruction').map(a => a.kind).join(',')) || new Set(lesson.activities.map(a => a.id)).size !== lesson.activities.length) return false;
  return lesson.activities.every(activity => {
    if (!text(activity.id) || !text(activity.prompt)) return false;
    if (activity.kind === 'instruction') return true;
    if (activity.kind === 'prediction' || activity.kind === 'diagnosis') return Array.isArray(activity.choices) && activity.choices.length > 1 && activity.choices.every((c: Choice) => text(c.id) && text(c.label)) && new Set(activity.choices.map((c: Choice) => c.id)).size === activity.choices.length && activity.choices.some((c: Choice) => c.id === activity.correct);
    return Array.isArray(activity.assertions) && activity.assertions.length > 0 && activity.assertions.every((a: Assertion) => scenarios.has(a.scenario) && roles.has(a.role) && a.quantity === 'current' && (a.direction === 'signed' || a.direction === 'magnitude') && Number.isFinite(a.min) && Number.isFinite(a.max) && a.min <= a.max && (a.direction !== 'magnitude' || a.min >= 0));
  });
}
export function evaluateGate(lesson: Lesson, attempt: Attempt, fault: Evidence, repair: Evidence): 'met' | 'not-met' | 'unavailable' {
  if (!validLesson(lesson)) return 'unavailable';
  const prediction = lesson.activities.find(a => a.kind === 'prediction');
  const diagnosis = lesson.activities.find(a => a.kind === 'diagnosis');
  const observe = lesson.activities.find(a => a.kind === 'observe');
  const build = lesson.activities.find(a => a.kind === 'repair');
  if (!prediction || !diagnosis || !observe || !build) return 'unavailable';
  if (attempt.prediction !== prediction.correct || attempt.diagnosis !== diagnosis.correct) return 'not-met';
  const verdicts = [evaluateAssertions(observe.assertions, fault), evaluateAssertions(build.assertions, repair)];
  return verdicts.includes('unavailable') ? 'unavailable' : verdicts.every(result => result === 'met') ? 'met' : 'not-met';
}
export function evaluateAssertions(assertions: readonly Assertion[], evidence: Evidence): 'met' | 'not-met' | 'unavailable' {
  if (!assertions.length || assertions.some(assertion => !Number.isFinite(evidence[assertion.scenario]?.[assertion.role]))) return 'unavailable';
  return assertions.every(assertion => { const raw = evidence[assertion.scenario]![assertion.role]!; const value = assertion.direction === 'magnitude' ? Math.abs(raw) : raw; return value >= assertion.min && value <= assertion.max; }) ? 'met' : 'not-met';
}
/** A stage requires all exact prerequisite lesson versions and its evidence-backed gate. */
export function evaluateStage({stage, progress, gate, attempt, fault, repair, transfer, currentRevision}: { stage: Stage; progress: Progress; gate: Lesson; attempt: Attempt; fault: SubmissionEvidence; repair: SubmissionEvidence; transfer?: SubmissionEvidence | undefined; currentRevision: number }): 'met' | 'not-met' | 'unavailable' {
  if (!text(stage.id) || !version(stage.version) || !text(stage.gate.id) || !version(stage.gate.version) || stage.gate.id !== gate.id || stage.gate.version !== gate.version || !Array.isArray(stage.lessons) || stage.lessons.some(item => !text(item.id) || !version(item.version))) return 'unavailable';
  if (stage.lessons.some(item => !progress.completed.some(done => done.id === item.id && done.version === item.version))) return 'not-met';
  if (!transfer || fault.phase !== 'fault' || repair.phase !== 'repair' || transfer.phase !== 'transfer' || ![fault.revision, repair.revision, transfer.revision, currentRevision].every(Number.isSafeInteger) || !(fault.revision < repair.revision && repair.revision < transfer.revision) || transfer.revision !== currentRevision) return 'unavailable';
  const verdict = evaluateGate(gate, attempt, fault.evidence, repair.evidence);
  if (verdict !== 'met') return verdict;
  const declared = gate.activities.find(activity => activity.kind === 'repair');
  if (!declared || !stage.transfer.length || stage.transfer.some(assertion => !declared.assertions.some(item => JSON.stringify(item) === JSON.stringify(assertion)))) return 'unavailable';
  return evaluateAssertions(stage.transfer, transfer.evidence);
}
const keysAre = (value: object, allowed: readonly string[]) => Object.keys(value).every(key => allowed.includes(key));
export function isProgress(value: unknown): value is Progress {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !keysAre(value, ['schemaVersion', 'completed', 'stages']) || !('schemaVersion' in value) || value.schemaVersion !== 1 || !('completed' in value) || !Array.isArray(value.completed)) return false;
  const validEntries = (items: unknown[]) => items.every(item => item && typeof item === 'object' && !Array.isArray(item) && keysAre(item, ['id', 'version']) && 'id' in item && text(item.id) && 'version' in item && version(item.version));
  return validEntries(value.completed) && (!('stages' in value) || (Array.isArray(value.stages) && validEntries(value.stages)));
}
export function parseProgress(raw: string | null): Progress {
  try {
    const parsed: unknown = JSON.parse(raw ?? 'null');
    if (isProgress(parsed)) return parsed;
  } catch { /* Invalid data is not evidence of completion. */ }
  return { schemaVersion: 1, completed: [] };
}
export function completeLesson(progress: Progress, lesson: Pick<Lesson, 'id' | 'version'>): Progress {
  if (progress.completed.some(item => item.id === lesson.id && item.version === lesson.version)) return progress;
  return { ...progress, completed: [...progress.completed, { id: lesson.id, version: lesson.version }] };
}
export function completeStage(progress: Progress, stage: Stage): Progress {
  if (progress.stages?.some(item => item.id === stage.id && item.version === stage.version)) return progress;
  return { ...progress, stages: [...(progress.stages ?? []), {id:stage.id, version:stage.version}] };
}
