import { areAdjacent, porcupinesOf } from './puzzle';
import type { Board, CellIndex, Puzzle } from './types';

/**
 * Cells ruled out by the porcupines already on the board: touching one, or in
 * a row, column or pen that already holds its quota (one in Classic, two in
 * Twins). This powers Auto-X.
 *
 * Auto-X marks are computed from the porcupines, not stored. Removing a
 * porcupine therefore removes exactly the marks it caused, the player's own
 * marks are never touched, and undo/redo needs no extra bookkeeping.
 */
export function excludedCells(puzzle: Puzzle, board: Board): Set<CellIndex> {
  const excluded = new Set<CellIndex>();
  const porcupines = porcupinesOf(board);
  if (porcupines.length === 0) return excluded;
  const { size, quota, rowOf, colOf, regionOf } = puzzle;

  const rowCount = new Array<number>(size).fill(0);
  const colCount = new Array<number>(size).fill(0);
  const regionCount = new Array<number>(size).fill(0);
  for (const p of porcupines) {
    rowCount[rowOf[p]]++;
    colCount[colOf[p]]++;
    regionCount[regionOf[p]]++;
  }

  for (let cell = 0; cell < puzzle.cellCount; cell++) {
    if (board[cell] !== 'empty') continue;
    if (
      rowCount[rowOf[cell]] >= quota ||
      colCount[colOf[cell]] >= quota ||
      regionCount[regionOf[cell]] >= quota ||
      porcupines.some((p) => areAdjacent(puzzle, cell, p))
    ) {
      excluded.add(cell);
    }
  }
  return excluded;
}
