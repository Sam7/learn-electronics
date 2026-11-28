import { CircuitBoard } from '../domain/circuit';
import type { BoardLayout, PartDefinition, PartPlacement, Result } from '../domain/circuit';

const rows = 'ABCDEFGHIJ'.split('');
const columns = Array.from({ length: 10 }, (_, i) => i + 1);
export const layout: BoardLayout = {
  id: 'breadboard-10', version: 1,
  holes: [...rows.flatMap(row => columns.map(col => `${row}${col}`)), ...['P', 'N'].flatMap(row => columns.map(col => `${row}${col}`))],
  conductiveGroups: [
    ...columns.flatMap(col => [['A','B','C','D','E'].map(row => `${row}${col}`), ['F','G','H','I','J'].map(row => `${row}${col}`)]),
    ...['P','N'].flatMap(row => [columns.slice(0, 5).map(col => `${row}${col}`), columns.slice(5).map(col => `${row}${col}`)]),
  ],
};
export const definitions: PartDefinition[] = [
  { id: 'battery', version: 1, model: { id: 'ideal-vdc', version: 1 }, terminals: ['positive', 'negative'], parameters: { voltageVolts: { min: -24, max: 24 } } },
  { id: 'resistor', version: 1, model: { id: 'ideal-r', version: 1 }, terminals: ['a', 'b'], parameters: { resistanceOhms: { min: 1, max: 1e9 } } },
  { id: 'diode', version: 1, model: { id: 'generic-diode', version: 1 }, terminals: ['anode', 'cathode'], parameters: {} },
  { id: 'switch', version: 1, model: { id: 'ideal-switch', version: 1 }, terminals: ['a', 'b'], parameters: { closed: { min: 0, max: 1 } } },
  { id: 'ammeter', version: 1, model: { id: 'ideal-ammeter', version: 1 }, terminals: ['red', 'black'], parameters: {} },
  { id: 'rated-resistor', version: 1, model: { id: 'mrs16-51r1', version: 1 }, terminals: ['a', 'b'], parameters: { resistanceOhms: { min: 51.1, max: 51.1 } } },
];
export type PartKind = 'battery' | 'resistor' | 'diode' | 'switch' | 'ammeter' | 'rated-resistor';
export function part(kind: PartKind, id: string, first: string, second: string): PartPlacement {
  const definition = definitions.find(item => item.id === kind)!;
  const values: Record<PartKind, Record<string, number>> = { battery: { voltageVolts: 5 }, resistor: { resistanceOhms: 1000 }, diode: {}, switch: { closed: 0 }, ammeter: {}, 'rated-resistor': { resistanceOhms: 51.1 } };
  return { id, definition: { id: kind, version: 1 }, terminals: { [definition.terminals[0]!]: first, [definition.terminals[1]!]: second }, parameters: values[kind] };
}
function required<T>(result: Result<T>): T { if (!result.ok) throw new Error(result.error.message); return result.value; }
export function starterBoard(): CircuitBoard {
  let board = required(CircuitBoard.create(layout, definitions));
  board = required(board.placePart(part('battery', 'battery-1', 'A1', 'A3')));
  board = required(board.placePart(part('resistor', 'resistor-1', 'B5', 'B3')));
  board = required(board.placePart(part('switch', 'switch-1', 'C1', 'C5')));
  return required(board.connect('D3', 'N1'));
}

