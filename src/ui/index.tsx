import { useState } from 'react';
import { inspectConnectivity } from '../domain/circuit';
import type { BoardSnapshot, PartPlacement } from '../domain/circuit';
import { voltageBetween } from '../application';
import type { AcceptedRun, ResistorRatingAssessment } from '../application';
import './styles.css';
export { LessonStep } from './lesson';

type Kind = 'battery' | 'resistor' | 'diode' | 'switch' | 'ammeter' | 'rated-resistor';
type Tool = Kind | 'wire' | 'reference' | 'select' | 'voltage';
interface WorkbenchProps {
  board: BoardSnapshot; message: string; runResult: AcceptedRun | null; ratings: readonly ResistorRatingAssessment[]; running: boolean; canUndo: boolean;
  readOnly?: boolean;
  onUndo(): void; onRun(): void; onReference(hole: string): boolean;
  onPlace(kind: Kind, first: string, second: string): string | null; onWire(first: string, second: string): boolean;
  onDeletePart(id: string): boolean; onDeleteWire(first: string, second: string): boolean;
  onRotate(id: string, terminals: Readonly<Record<string, string>>): boolean; onSwitch(id: string, closed: boolean): boolean;
}
const labels: Record<Kind, string> = { battery: 'Battery', resistor: 'Resistor', diode: 'LED (generic diode model)', switch: 'Switch', ammeter: 'Ammeter (ideal)', 'rated-resistor': '51.1 Ω rated resistor' };
const rowY: Record<string, number> = { P: 48, A: 105, B: 132, C: 159, D: 186, E: 213, F: 263, G: 290, H: 317, I: 344, J: 371, N: 418 };
const point = (hole: string) => ({ x: 65 + (Number(hole.slice(1)) - 1) * 55, y: rowY[hole[0]!]! });

/** This editor renders the ten-column P/A–J/N breadboard layout, version 1. */
export function Workbench(props: WorkbenchProps) {
  const { board } = props;
  const expected = 'ABCDEFGHIJPN'.split('').flatMap(row => Array.from({ length: 10 }, (_, index) => `${row}${index + 1}`));
  if (board.layout.id !== 'breadboard-10' || board.layout.version !== 1 || expected.length !== board.layout.holes.length || expected.some(hole => !board.layout.holes.includes(hole))) throw new Error('Workbench requires the breadboard-10 version 1 layout.');
  const [tool, setTool] = useState<Tool>('select');
  const [first, setFirst] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [xray, setXray] = useState(false);
  const [probes, setProbes] = useState<{red:string; black:string} | null>(null);
  const connectivity = inspectConnectivity(board);
  const chosen = board.parts.find(part => part.id === selected);
  const orderedTerminals = (item: PartPlacement): [string, string][] => {
    const definition = board.definitions.find(candidate => candidate.id === item.definition.id && candidate.version === item.definition.version);
    if (!definition) throw new Error('Part definition is missing.');
    return definition.terminals.map(name => [name, item.terminals[name]!]);
  };
  const changeTool = (next: Tool) => { setTool(next); setFirst(null); setSelected(null); };
  const hole = (name: string) => {
    if (tool === 'reference') { if (props.onReference(name)) changeTool('select'); return; }
    if (tool === 'select') { const found = board.parts.find(part => Object.values(part.terminals).includes(name)); setSelected(found?.id ?? null); return; }
    if (tool === 'voltage') { if (!first) setFirst(name); else { setProbes({ red: first, black: name }); setFirst(null); } return; }
    if (!first) { setFirst(name); return; }
    if (tool === 'wire') { if (props.onWire(first, name)) setFirst(null); return; }
    const id = props.onPlace(tool, first, name);
    if (id) { setFirst(null); setTool('select'); setSelected(id); }
  };
  const rotate = () => {
    if (!chosen) return;
    const entries = orderedTerminals(chosen);
    if (entries.length === 2) props.onRotate(chosen.id, { [entries[0]![0]]: entries[1]![1], [entries[1]![0]]: entries[0]![1] });
  };
  return <main className="shell">
    <header><p className="eyebrow">ELECTRONICS STEPS / WORKBENCH</p><h1>Explore a switched circuit</h1><p>Choose a reference, run the circuit, then change it and run again.</p></header>
    {!props.readOnly && <><section className="tools" aria-label="Workbench tools"><strong>Place a part</strong>
      {(Object.keys(labels) as Kind[]).map(kind => <button key={kind} aria-pressed={tool === kind} onClick={() => changeTool(kind)}>{labels[kind]}</button>)}
      <button aria-pressed={tool === 'wire'} onClick={() => changeTool('wire')}>Wire</button><button aria-pressed={tool === 'voltage'} onClick={() => changeTool('voltage')}>Voltage probes</button><button aria-pressed={tool === 'reference'} onClick={() => changeTool('reference')}>Choose reference</button><button aria-pressed={tool === 'select'} onClick={() => changeTool('select')}>Select</button>
    </section>
    <p className="instruction">{tool === 'reference' ? 'Choose any hole as the reference.' : tool === 'select' ? 'Select a part from the list or one of its holes.' : tool === 'voltage' ? (first ? `Red probe: ${first}. Choose the black probe hole.` : 'Choose the red probe hole, then the black probe hole.') : tool === 'ammeter' ? (first ? `Red terminal: ${first}. Choose the black terminal hole.` : 'Choose the red terminal hole, then the black terminal hole in a circuit break.') : first ? `First hole: ${first}. Choose the second hole.` : `Choose the first hole for ${tool === 'wire' ? 'the wire' : labels[tool]}.`}</p></>}
    <div className="workspace"><section className="board-panel" aria-label="Breadboard"><div className="board-scroll"><div className="board" style={{ aspectRatio: '640 / 465' }}>
      <svg viewBox="0 0 640 465" aria-hidden="true">
        <rect x="5" y="5" width="630" height="455" rx="20" fill="#f2eee4" stroke="#a9a69c" />
        {'PABCDEFGHIJN'.split('').map(row => <text data-coordinate={row} key={row} x="25" y={rowY[row]! + 4} fontSize="11">{row}</text>)}
        {Array.from({ length: 10 }, (_, index) => <text data-coordinate={index + 1} key={index} x={65 + index * 55} y="82" textAnchor="middle" fontSize="11">{index + 1}</text>)}
        <rect x="28" y="232" width="570" height="14" rx="7" fill="#c7c3b9" />
        {xray && board.layout.conductiveGroups.map((group, index) => { const a = point(group[0]!); const b = point(group[group.length - 1]!); return <line key={index} data-conductive-group={group.join(',')} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b7caaf" strokeWidth="15" strokeLinecap="round" />; })}
        {board.jumpers.map(wire => { const a = point(wire.from); const b = point(wire.to); return <line key={`${wire.from}-${wire.to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1f7185" strokeWidth="7" />; })}
        {board.parts.map(item => { const [a, b] = orderedTerminals(item).map(([, position]) => point(position)); if (!a || !b) return null; const x = (a.x + b.x) / 2; const y = (a.y + b.y) / 2; return <g key={item.id} data-part={item.id} data-terminals={JSON.stringify(item.terminals)}>
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#495765" strokeWidth="4"/><rect x={x - 25} y={y - 11} width="50" height="22" rx={item.definition.id === 'diode' ? 11 : 4} fill={item.id === selected ? '#e7bd61' : '#ded0ae'} stroke="#364b50"/><text x={x} y={y + 4} textAnchor="middle" fontSize="10" fill="#172d32">{item.definition.id === 'battery' ? '5 V' : item.definition.id === 'resistor' ? '1 kΩ' : item.definition.id === 'rated-resistor' ? '51.1 Ω' : item.definition.id === 'ammeter' ? 'A' : item.definition.id === 'diode' ? 'DIODE' : item.parameters.closed ? 'CLOSED' : 'OPEN'}</text>
          {(item.definition.id === 'battery' || item.definition.id === 'diode' || item.definition.id === 'ammeter') && <><text x={a.x} y={a.y - 15} textAnchor="middle" fontSize="10">{item.definition.id === 'battery' ? '+' : item.definition.id === 'ammeter' ? 'red' : 'anode'}</text><text x={b.x} y={b.y - 15} textAnchor="middle" fontSize="10">{item.definition.id === 'battery' ? '−' : item.definition.id === 'ammeter' ? 'black' : 'cathode'}</text></>}
        </g>; })}
      </svg>
      {board.layout.holes.map(name => { const p = point(name); const occupant = board.parts.flatMap(part => orderedTerminals(part).map(([terminal, position]) => ({ part, terminal, position }))).find(item => item.position === name); const wire = board.jumpers.some(item => item.from === name || item.to === name); const occupied = !!occupant || wire; const description = occupant ? `, ${occupant.part.id}, ${occupant.terminal}` : wire ? ', wire endpoint' : ', empty'; return <button key={name} disabled={props.readOnly} className={`hole ${occupied ? 'occupied' : ''} ${board.reference === name ? 'reference' : ''} ${first === name ? 'pending' : ''}`} style={{ left: `${p.x / 640 * 100}%`, top: `${p.y / 465 * 100}%` }} aria-label={`Hole ${name}${description}${board.reference === name ? ', reference' : ''}`} title={`${name}${occupied ? ' occupied' : ''}${board.reference === name ? ' reference' : ''}`} onClick={() => hole(name)} />; })}
    </div></div>
    {xray && <p>Physical connections shown: split rails and centre trench. Switch contacts do not join strips in this view.</p>}
    {xray && first && <p>Connected to {first}: {connectivity.nets.find(net => net.id === connectivity.holeNet(first))?.holes.join(', ')}</p>}
    {props.readOnly && <p>Connections: {board.parts.map(item => `${labels[item.definition.id as Kind]} ${item.id}, ${orderedTerminals(item).map(([terminal, hole]) => `${terminal} ${hole}`).join(', ')}`).join('; ')}. Wires: {board.jumpers.map(wire => `${wire.from} to ${wire.to}`).join('; ')}.</p>}
    </section>{!props.readOnly && <aside aria-label="Controls and results"><h2>Parts on board</h2><ul className="parts">{board.parts.map(item => <li key={item.id}><button aria-pressed={item.id === selected} onClick={() => { setSelected(item.id); setTool('select'); setFirst(null); }}>{labels[item.definition.id as Kind]} ({item.id}) {orderedTerminals(item).map(([terminal, position]) => <span key={terminal}>{terminal}: {position}{terminal === 'positive' ? ' (+)' : terminal === 'negative' ? ' (−)' : ''} </span>)}</button>{item.definition.id === 'switch' && <button onClick={() => props.onSwitch(item.id, !item.parameters.closed)}>{item.parameters.closed ? 'Open switch' : 'Close switch'}</button>}</li>)}</ul>
      <div className="actions"><button disabled={!chosen} onClick={rotate}>Rotate selected</button><button disabled={!chosen} onClick={() => { if (chosen && props.onDeletePart(chosen.id)) setSelected(null); }}>Delete selected</button></div>
      {board.jumpers.map(wire => <button key={`${wire.from}-${wire.to}`} onClick={() => props.onDeleteWire(wire.from, wire.to)}>Delete wire {wire.from}–{wire.to}</button>)}
      <p>LED shape uses a generic diode teaching model. It has no optical or brightness simulation and is not manufacturer-calibrated.</p>
      <p>Voltage probes draw no current. The ideal ammeter has zero burden; insert it into a break. Across a component it changes the circuit and reads its own branch current.</p>
      <div className="actions"><button disabled={!props.canUndo} onClick={props.onUndo}>Undo</button><button onClick={() => setXray(!xray)}>{xray ? 'Hide X-ray' : 'Show X-ray'}</button><button disabled={props.running} onClick={props.onRun}>Run simulation</button></div>
      <p>Reference: {board.reference ?? 'not chosen'}</p><p role="status">{props.message}</p>
      {probes && <p>Voltage probes: red {probes.red}, black {probes.black}: {props.runResult ? (() => { const v = voltageBetween(props.runResult!, probes.red, probes.black); return v.ok ? `${Number(v.volts.toPrecision(5))} V` : 'unavailable (probe net not solved)'; })() : 'run simulation to measure'}</p>}
      {props.runResult && <><section aria-label="Simulator currents"><h2>Simulator currents</h2><p>Signed current into the first named terminal:</p><ul>{Object.entries(props.runResult.readings.currents).map(([id, amps]) => <li key={id}>{board.parts.find(item => item.id === id)?.definition.id === 'ammeter' ? 'Ammeter current' : 'Simulator current'}: {id}: {Number((amps * 1000).toPrecision(5))} mA</li>)}{props.runResult.readings.unavailableCurrents.map(id => <li key={id}>Simulator current: {id}: unavailable (ideal switch)</li>)}</ul></section><section aria-label="Power ratings"><h2>Power ratings</h2>{props.ratings.map(rating => <p key={rating.partId}>{rating.partId}: {rating.status === 'within' || rating.status === 'above' ? `${Number(rating.watts.toPrecision(5))} W, ${rating.status} ${rating.limitWatts} W (${rating.condition}). Nominal ideal model; not a thermal damage prediction.` : rating.status === 'unrated' ? 'unrated' : 'power rating unavailable'}</p>)}</section></>}
    </aside>}</div>
  </main>;
}
