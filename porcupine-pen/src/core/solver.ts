import type { CellIndex, Puzzle } from './types';

export interface SolveResult {
  /** Number of solutions found, capped at `limit`. */
  readonly count: number;
  /** The first solution found, as flat cell indices ordered by row. */
  readonly firstSolution: readonly CellIndex[] | null;
  /** Every solution found (at most `limit`), each as flat cell indices ordered by row. */
  readonly solutions: readonly (readonly CellIndex[])[];
}

/**
 * Counts solutions with row-by-row backtracking.
 *
 * Because each row holds exactly one porcupine, we choose a column per row.
 * A column is allowed when its column and region are still free and it is
 * more than one column away from the previous row's porcupine. That last check
 * covers the whole quill rule: porcupines two or more rows apart can never touch.
 *
 * Stops once `limit` solutions are found. The default of 2 is enough to tell
 * "unique" (1) from "ambiguous" (2+).
 */
export function solve(puzzle: Puzzle, limit = 2): SolveResult {
  const { size, regionOf } = puzzle;
  const usedCols = new Array<boolean>(size).fill(false);
  const usedRegions = new Array<boolean>(size).fill(false);
  const placement: number[] = []; // placement[row] = column
  const solutions: CellIndex[][] = [];

  const place = (row: number): void => {
    if (solutions.length >= limit) return;
    if (row === size) {
      solutions.push(placement.map((col, r) => r * size + col));
      return;
    }
    const prevCol = row > 0 ? placement[row - 1] : -10;
    for (let col = 0; col < size; col++) {
      if (usedCols[col] || Math.abs(col - prevCol) <= 1) continue;
      const region = regionOf[row * size + col];
      if (usedRegions[region]) continue;

      usedCols[col] = true;
      usedRegions[region] = true;
      placement.push(col);
      place(row + 1);
      placement.pop();
      usedCols[col] = false;
      usedRegions[region] = false;
      if (solutions.length >= limit) return;
    }
  };

  place(0);
  return { count: solutions.length, firstSolution: solutions[0] ?? null, solutions };
}

export function hasUniqueSolution(puzzle: Puzzle): boolean {
  return solve(puzzle, 2).count === 1;
}
