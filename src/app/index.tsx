import { useRef, useState } from 'react';
import { createNgspiceAdapter, browserProgress } from '../adapters';
import { assessResistorRatings, assessScenarios, SimulationSession } from '../application';
import type { AcceptedRun } from '../application';
import { CircuitBoard, compileCircuit, prepareOperatingPoint, operatingPointCatalog } from '../domain/circuit';
import type { Result, SavedBoard } from '../domain/circuit';
import { completeLesson, completeStage, evaluateAssertions, evaluateGate, evaluateStage, validLesson } from '../domain/learning';
import type { Lesson, Observation, Stage, SubmissionEvidence } from '../domain/learning';
import { lessons } from '../curriculum';
import { LessonStep, Workbench } from '../ui';
import { definitions, layout, part, starterBoard } from './board';
import type { PartKind } from './board';

export function App() {
  const [board, setBoard] = useState(starterBoard);
  const [history, setHistory] = useState<CircuitBoard[]>([]);
  const [message, setMessage] = useState('Choose a reference hole before running.');
  const [runResult, setRunResult] = useState<AcceptedRun | null>(null);
  const [running, setRunning] = useState(false);
  const [learning, setLearning] = useState(false);
  const [entry, setEntry] = useState<{ lesson: Lesson; fixture: SavedBoard; stage?: {definition: Stage; fixture: SavedBoard} }>(lessons[0]!);
  const { lesson } = entry;
  const [prediction, setPrediction] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<string | null>(null);
  const [observation, setObservation] = useState<Observation | null>(null);
  const [faultEvidence, setFaultEvidence] = useState<SubmissionEvidence | null>(null);
  const [repairEvidence, setRepairEvidence] = useState<SubmissionEvidence | null>(null);
  const [lessonStatus, setLessonStatus] = useState('');
  const [hint, setHint] = useState(false);
  const [progressStore] = useState(() => browserProgress(window));
  const [progress, setProgress] = useState(() => progressStore.load());
  const revision = useRef(0);
  const nextId = useRef(1);
  const controller = useRef<AbortController | null>(null);
  const session = useRef<SimulationSession | null>(null);
  const invalidate = () => { revision.current += 1; controller.current?.abort(); session.current?.invalidate(); setRunResult(null); setRunning(false); };
  const commit = (result: Result<CircuitBoard>) => {
    if (!result.ok) { setMessage(result.error.message); return false; }
    invalidate(); setHistory(previous => [...previous, board]); setBoard(result.value); setMessage('Board changed. Run again to see current.'); return true;
  };
  const undo = () => { const previous = history.at(-1); if (!previous) return; invalidate(); setBoard(previous); setHistory(history.slice(0, -1)); setMessage('Undo complete. Run again to see current.'); };
  const startLesson = (selectedEntry: { lesson: Lesson; fixture: SavedBoard; stage?: {definition: Stage; fixture: SavedBoard} }) => {
    invalidate();
    setEntry(selectedEntry);
    const { lesson: selected, fixture } = selectedEntry;
    const restored = CircuitBoard.restore(fixture, layout, definitions);
    if (!validLesson(selected) || !restored.ok || selected.prerequisites.some(required => !progress.completed.some(done => done.id === required.id && done.version === required.version))) { setLessonStatus('This lesson is unavailable. Complete its prerequisites.'); setLearning(false); setMessage('This lesson is unavailable. Complete its prerequisites.'); return; }
    setBoard(restored.value); setHistory([]); setPrediction(null); setDiagnosis(null); setObservation(null); setFaultEvidence(null); setRepairEvidence(null); setHint(false); setLessonStatus(''); setMessage(''); setLearning(true);
  };
  const scenarioRun = async (purpose: 'observe' | 'repair') => {
    invalidate();
    const runRevision = revision.current;
    const active = new AbortController(); controller.current = active;
    session.current ??= new SimulationSession(createNgspiceAdapter());
    setRunning(true); setLessonStatus('Running both scenarios…');
    const result = await assessScenarios(board, runRevision, lesson, session.current, active.signal, operatingPointCatalog);
    if (revision.current !== runRevision || active.signal.aborted) return;
    setRunning(false);
    if (result.status === 'unavailable') { if (purpose === 'observe') setObservation({status:'unavailable'}); setLessonStatus('Measurements are unavailable. Check the circuit and try again.'); return; }
    if (purpose === 'observe') {
      const observed = lesson.activities.find(activity => activity.kind === 'observe');
      const verdict = observed ? evaluateAssertions(observed.assertions, result.evidence) : 'unavailable';
      if (verdict !== 'met') { setObservation({status:verdict}); setLessonStatus(verdict === 'not-met' ? 'The observations do not meet the activity requirements. Try again.' : 'Measurements are unavailable. Check the circuit and try again.'); return; }
      setObservation({status:'met',evidence:result.evidence});
      setFaultEvidence({phase:'fault',revision:runRevision,evidence:result.evidence});
      if (!lesson.activities.some(activity => activity.kind === 'repair')) {
        const next = completeLesson(progress, lesson); setProgress(next);
        setLessonStatus(progressStore.save(next) ? 'Observation complete.' : 'Observation complete, but progress could not be saved.');
      } else setLessonStatus('Compare the observations, then choose a diagnosis.');
      return;
    }
    if (!faultEvidence) { setLessonStatus('Assessment evidence is unavailable.'); return; }
    if (!repairEvidence) {
      const verdict = evaluateGate(lesson, { prediction, diagnosis }, faultEvidence.evidence, result.evidence);
      if (verdict !== 'met') { setLessonStatus(verdict === 'unavailable' ? 'Assessment evidence is unavailable.' : 'The requirements are not yet met. Review your prediction, diagnosis and circuit.'); return; }
      if (entry.stage) {
        const restored = CircuitBoard.restore(entry.stage.fixture, layout, definitions);
        if (!restored.ok) { setLessonStatus('Transfer circuit is unavailable.'); return; }
        setRepairEvidence({phase:'repair',revision:runRevision,evidence:result.evidence});
        invalidate(); setBoard(restored.value); setHistory([]); setMessage(''); setLessonStatus('Repair passed. Complete the different transfer circuit.'); return;
      }
      const next = completeLesson(progress, lesson); setProgress(next);
      setLessonStatus(progressStore.save(next) ? 'The lesson requirements are met.' : 'Lesson passed, but progress could not be saved.'); return;
    }
    if (!entry.stage) { setLessonStatus('Stage is unavailable.'); return; }
    const verdict = evaluateStage({stage:entry.stage.definition, progress, gate:lesson, attempt:{prediction,diagnosis}, fault:faultEvidence, repair:repairEvidence, transfer:{phase:'transfer',revision:runRevision,evidence:result.evidence},currentRevision:revision.current});
    if (verdict !== 'met') { setLessonStatus(verdict === 'unavailable' ? 'Assessment evidence is unavailable.' : 'The requirements are not yet met. Review your prediction, diagnosis and circuit.'); return; }
    const next = completeStage(completeLesson(progress, lesson), entry.stage.definition); setProgress(next);
    setLessonStatus(progressStore.save(next) ? 'Both scenarios and your answers meet the rehearsal requirements.' : 'Rehearsal passed, but progress could not be saved.');
  };
  const run = async () => {
    invalidate();
    const compiled = compileCircuit(board);
    const prepared = prepareOperatingPoint(compiled, operatingPointCatalog);
    if (!prepared.ok) {
      const error = prepared.error;
      const meterInvolved = board.snapshot().parts.some(item => item.definition.id === 'ammeter' && error.partIds.includes(item.id));
      const guidance = meterInvolved ? ' Open the branch and insert the ammeter in series; use voltage mode across a supply.' : '';
      setMessage(error.code === 'missing-reference' ? 'Choose a reference hole before running.' : `${error.message}${error.partIds.length ? ` Parts: ${error.partIds.join(', ')}.` : ''}${guidance}`);
      return;
    }
    const runRevision = revision.current;
    const active = new AbortController(); controller.current = active;
    session.current ??= new SimulationSession(createNgspiceAdapter());
    setMessage('Running simulation…'); setRunning(true);
    const result = await session.current.solve({ circuit: prepared.value, requestId: `run-${runRevision}`, revision: runRevision, scenario: 'workbench' }, active.signal);
    if (revision.current !== runRevision || active.signal.aborted) return;
    setRunning(false);
    if (result.status === 'failed') { setMessage(`Simulation failed: ${result.error.message}`); return; }
    setRunResult({ compiled, prepared: prepared.value, readings: result.value });
    setMessage('Run complete. Current is into each first named terminal of each part.');
  };
  const completed = progress.completed.some(item => item.id === lesson.id && item.version === lesson.version);
  const restart = () => startLesson(entry);
  return <><div className="shell">{lessons.map(item => <button key={item.lesson.id} onClick={() => startLesson(item)}>Start {item.lesson.title}</button>)}{learning && <button onClick={() => { invalidate(); setLearning(false); }}>Return to sandbox</button>}</div>
  {learning && <LessonStep key={`${lesson.id}-${lesson.version}`} lesson={lesson} prediction={prediction} diagnosis={diagnosis} observation={observation} status={lessonStatus} busy={running} complete={completed} hint={hint} transfer={!!repairEvidence} onPrediction={setPrediction} onObserve={() => { void scenarioRun('observe'); }} onDiagnosis={setDiagnosis} onAssess={() => { void scenarioRun('repair'); }} onHint={() => setHint(true)} onRetry={restart} />}
  <Workbench readOnly={learning && !diagnosis} board={board.snapshot()} message={message} runResult={runResult} ratings={runResult ? assessResistorRatings(runResult.prepared, runResult.readings, operatingPointCatalog) : []} running={running} canUndo={history.length > 0}
    onUndo={undo} onRun={() => { void run(); }}
    onReference={hole => commit(board.setReference(hole))}
    onPlace={(kind: PartKind, first, second) => { const id = `${kind}-${++nextId.current}`; return commit(board.placePart(part(kind, id, first, second))) ? id : null; }}
    onWire={(first, second) => commit(board.connect(first, second))}
    onDeletePart={id => commit(board.removePart(id))}
    onDeleteWire={(first, second) => commit(board.disconnect(first, second))}
    onRotate={(id, terminals) => commit(board.movePart(id, terminals))}
    onSwitch={(id, closed) => commit(board.setParameters(id, { closed: closed ? 1 : 0 }))} /></>;
}
