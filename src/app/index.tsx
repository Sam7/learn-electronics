import { useRef, useState } from 'react';
import { createNgspiceAdapter } from '../adapters';
import { assessResistorRatings, SimulationSession } from '../application';
import type { AcceptedRun } from '../application';
import { compileCircuit, prepareOperatingPoint, operatingPointCatalog } from '../domain/circuit';
import type { CircuitBoard, Result } from '../domain/circuit';
import { Workbench } from '../ui';
import { part, starterBoard } from './board';
import type { PartKind } from './board';

export function App() {
  const [board, setBoard] = useState(starterBoard);
  const [history, setHistory] = useState<CircuitBoard[]>([]);
  const [message, setMessage] = useState('Choose a reference hole before running.');
  const [runResult, setRunResult] = useState<AcceptedRun | null>(null);
  const [running, setRunning] = useState(false);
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
  return <Workbench board={board.snapshot()} message={message} runResult={runResult} ratings={runResult ? assessResistorRatings(runResult.prepared, runResult.readings, operatingPointCatalog) : []} running={running} canUndo={history.length > 0}
    onUndo={undo} onRun={() => { void run(); }}
    onReference={hole => commit(board.setReference(hole))}
    onPlace={(kind: PartKind, first, second) => { const id = `${kind}-${++nextId.current}`; return commit(board.placePart(part(kind, id, first, second))) ? id : null; }}
    onWire={(first, second) => commit(board.connect(first, second))}
    onDeletePart={id => commit(board.removePart(id))}
    onDeleteWire={(first, second) => commit(board.disconnect(first, second))}
    onRotate={(id, terminals) => commit(board.movePart(id, terminals))}
    onSwitch={(id, closed) => commit(board.setParameters(id, { closed: closed ? 1 : 0 }))} />;
}
