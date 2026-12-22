import { areAdjacent, porcupinesOf } from './puzzle';
import { solve } from './solver';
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

export type Hint =
  /** A porcupine that isn't part of the solution. */
  | { readonly kind: 'wrongPorcupine'; readonly cell: CellIndex }
  /** An × on a cell where a porcupine belongs. */
  | { readonly kind: 'wrongMark'; readonly cell: CellIndex }
  /** A correct porcupine to place. */
  | { readonly kind: 'reveal'; readonly cell: CellIndex }
  /** Nothing to suggest: already solved, or the level has no solution. */
  | { readonly kind: 'none' };

/**
 * Suggests the most useful next step:
 * 1. Point out a misplaced porcupine, since every later step depends on fixing it.
 * 2. Point out an × covering a solution cell.
 * 3. Otherwise reveal one correct porcupine, taking the row with the fewest
 *    open cells. That is the step a careful player is closest to finding.
 *
 * Bundled and generated levels have exactly one solution, so the solver's
 * answer is the answer.
 */
export function getHint(puzzle: Puzzle, board: Board): Hint {
  const solution = solve(puzzle, 1).firstSolution;
  if (!solution) return { kind: 'none' };
  const solutionSet = new Set(solution);

  const wrongPorcupine = porcupinesOf(board).find((cell) => !solutionSet.has(cell));
  if (wrongPorcupine !== undefined) return { kind: 'wrongPorcupine', cell: wrongPorcupine };

  const wrongMark = solution.find((cell) => board[cell] === 'marked');
  if (wrongMark !== undefined) return { kind: 'wrongMark', cell: wrongMark };

  const excluded = excludedCells(puzzle, board);
  const openCellsInRow = (row: number): number => {
    let open = 0;
    for (let col = 0; col < puzzle.size; col++) {
      const cell = row * puzzle.size + col;
      if (board[cell] === 'empty' && !excluded.has(cell)) open++;
    }
    return open;
  };

  let best: CellIndex | null = null;
  let bestOpen = Infinity;
  for (const cell of solution) {
    if (board[cell] === 'porcupine') continue;
    const open = openCellsInRow(puzzle.rowOf[cell]);
    if (open < bestOpen) {
      best = cell;
      bestOpen = open;
    }
  }
  return best === null ? { kind: 'none' } : { kind: 'reveal', cell: best };
}
