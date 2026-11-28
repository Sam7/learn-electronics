import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CircuitBoard } from '../domain/circuit';
import type { BoardSnapshot } from '../domain/circuit';
import { Workbench } from './index';

const holes = 'ABCDEFGHIJPN'.split('').flatMap(row => Array.from({ length: 10 }, (_, i) => `${row}${i + 1}`));
const board: BoardSnapshot = {
  layout: { id: 'breadboard-10', version: 1, holes, conductiveGroups: [] },
  definitions: [{ id: 'battery', version: 1, model: { id: 'ideal-vdc', version: 1 }, terminals: ['positive', 'negative'], parameters: { voltageVolts: { min: -24, max: 24 } } }],
  parts: [{ id: 'battery-1', definition: { id: 'battery', version: 1 }, terminals: { negative: 'A3', positive: 'A1' }, parameters: { voltageVolts: 5 } }], jumpers: [], reference: null,
};
const yes = () => true;
const render = () => renderToStaticMarkup(<Workbench board={board} message="Choose a reference hole before running." runResult={null} ratings={[]} running={false} canUndo={false} onUndo={() => {}} onRun={() => {}} onReference={yes} onPlace={() => null} onWire={yes} onDeletePart={yes} onDeleteWire={yes} onRotate={yes} onSwitch={yes} />);

it('prompts for a reference and hides simulator currents before a run', () => {
  const markup = render();
  expect(markup).toContain('Choose a reference hole before running.');
  expect(markup).toContain('Run simulation');
  expect(markup).not.toContain('Simulator current:');
});

it('renders polarity from definition order even when placement keys are reordered', () => {
  expect(CircuitBoard.fromSnapshot(board, board.layout, board.definitions).ok).toBe(true);
  const markup = render();
  expect(markup).toContain('x="65" y="90" text-anchor="middle" font-size="10">+</text>');
  expect(markup.indexOf('positive: A1')).toBeLessThan(markup.indexOf('negative: A3'));
});
