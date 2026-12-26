/**
 * What screen readers say about the board (core/speech.ts).
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { resolveLevel } from '@/core/levelRegistry';
import { createEmptyBoard, createPuzzle, regionsFromRows } from '@/core/puzzle';
import { cellLabels, describeGroup, describeMarks, describeMove } from '@/core/speech';
import type { Board, CellState } from '@/core/types';

const puzzle = createPuzzle({
  id: 'speech',
  name: 'Speech',
  size: 4,
  regions: regionsFromRows(['AABB', 'ACBB', 'CCCD', 'CDDD']),
});
const empty = createEmptyBoard(4);
const withCells = (cells: Readonly<Record<number, CellState>>): Board => empty.map((state, i) => cells[i] ?? state);
const NONE: ReadonlySet<number> = new Set();

describe('screen reader texts', () => {
  test('a square says where it is and in which garden', () => {
    assert.equal(cellLabels(puzzle)[5], 'Row 2, column 2, third garden');
    const burrow = cellLabels(createPuzzle(resolveLevel('burrows-6-easy-1')!));
    assert.ok(burrow.some((label) => label.endsWith('garden with a tunnel')));
  });

  test('a garden is read row by row, with only its open squares', () => {
    assert.equal(
      describeGroup(puzzle, empty, NONE, { kind: 'pen', index: 2 }),
      'Third garden, 5 squares. 0 of 1 hedgehog. Open: row 2, column 2; row 3, columns 1 to 3; row 4, column 1.',
    );
    assert.equal(
      describeGroup(puzzle, withCells({ 5: 'marked', 9: 'marked' }), new Set([12]), { kind: 'pen', index: 2 }),
      'Third garden, 5 squares. 0 of 1 hedgehog. Open: row 3, columns 1 and 3.',
    );
  });

  test('a row or column is read garden by garden', () => {
    assert.equal(
      describeGroup(puzzle, withCells({ 1: 'porcupine' }), new Set([0, 2, 3]), { kind: 'row', index: 0 }),
      'Row 1, 4 squares. 1 of 1 hedgehog: column 2 in the first garden. Nothing open.',
    );
    assert.equal(
      describeGroup(puzzle, empty, NONE, { kind: 'column', index: 0 }),
      'Column 1, 4 squares. 0 of 1 hedgehog. Open: rows 1 to 2 in the first garden; rows 3 to 4 in the third garden.',
    );
  });

  test('highlights and outlines are named', () => {
    assert.equal(
      describeMarks(puzzle, [{ kind: 'pen', index: 0 }, { kind: 'row', index: 2 }], [5, 6]),
      'Highlighted: first garden, row 3. Outlined: row 2, column 2; row 2, column 3.',
    );
    assert.equal(describeMarks(puzzle, [], []), '');
  });

  test('a move says what changed, and why it conflicts', () => {
    assert.equal(describeMove(puzzle, empty, empty), null);
    assert.equal(describeMove(puzzle, empty, withCells({ 5: 'marked' })), '×. Row 2, column 2.');
    assert.equal(describeMove(puzzle, withCells({ 5: 'marked' }), empty), 'Empty. Row 2, column 2.');
    const one = withCells({ 1: 'porcupine' });
    assert.equal(describeMove(puzzle, empty, one), 'Hedgehog. Row 1, column 2.');
    assert.equal(
      describeMove(puzzle, one, withCells({ 1: 'porcupine', 0: 'porcupine' })),
      'Hedgehog. Row 1, column 1. Conflict: too many in row 1, too many in the first garden, touches another hedgehog.',
    );
    assert.equal(describeMove(puzzle, empty, withCells({ 5: 'marked', 6: 'marked' })), '2 squares changed.');
    assert.equal(describeMove(puzzle, withCells({ 5: 'marked', 6: 'marked' }), empty), 'Board cleared.');
  });
});
