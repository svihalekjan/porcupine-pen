import type { CellIndex, Puzzle } from './types';

export interface SolveResult {
  /** Number of solutions found, capped at `limit`. */
  readonly count: number;
  /** The first solution found, as flat cell indices in row-major order. */
  readonly firstSolution: readonly CellIndex[] | null;
  /** Every solution found (at most `limit`), each as flat cell indices in row-major order. */
  readonly solutions: readonly (readonly CellIndex[])[];
}

/**
 * Column choices for one row: every set of `quota` columns with no two
 * neighbours (porcupines in the same row can't touch either), in
 * lexicographic order. For quota 1 this is simply [[0], [1], …].
 */
function rowChoices(size: number, quota: number): number[][] {
  const result: number[][] = [];
  const build = (start: number, picked: number[]): void => {
    if (picked.length === quota) {
      result.push([...picked]);
      return;
    }
    for (let col = start; col < size; col++) {
      const last = picked.at(-1);
      if (last !== undefined && col - last <= 1) continue;
      picked.push(col);
      build(col + 1, picked);
      picked.pop();
    }
  };
  build(0, []);
  return result;
}

/**
 * Counts solutions with row-by-row backtracking.
 *
 * Each row gets exactly `quota` porcupines, so we choose a set of columns per
 * row. A choice is allowed when its columns and regions still have room and no
 * column is within one of the previous row's porcupines. That last check covers
 * the whole quill rule: porcupines two or more rows apart can never touch.
 *
 * After each row, branches that can no longer succeed are cut: a column needing
 * more porcupines than there are rows left, or a pen needing more than it has
 * cells left below.
 *
 * Stops once `limit` solutions are found. The default of 2 is enough to tell
 * "unique" (1) from "ambiguous" (2+).
 */
export function solve(puzzle: Puzzle, limit = 2): SolveResult {
  const { size, quota, regionOf } = puzzle;
  const choices = rowChoices(size, quota);
  const colCount = new Array<number>(size).fill(0);
  const regionCount = new Array<number>(size).fill(0);

  // cellsBelow[row][region] = cells of `region` in rows >= row.
  const cellsBelow: number[][] = Array.from({ length: size + 1 }, () => new Array<number>(size).fill(0));
  for (let row = size - 1; row >= 0; row--) {
    for (let region = 0; region < size; region++) cellsBelow[row][region] = cellsBelow[row + 1][region];
    for (let col = 0; col < size; col++) cellsBelow[row][regionOf[row * size + col]]++;
  }

  const chosen: number[][] = []; // chosen[row] = columns
  const solutions: CellIndex[][] = [];

  const stillPossible = (nextRow: number): boolean => {
    const rowsLeft = size - nextRow;
    for (let i = 0; i < size; i++) {
      if (quota - colCount[i] > rowsLeft) return false;
      if (quota - regionCount[i] > cellsBelow[nextRow][i]) return false;
    }
    return true;
  };

  const place = (row: number): void => {
    if (solutions.length >= limit) return;
    if (row === size) {
      solutions.push(chosen.flatMap((cols, r) => cols.map((col) => r * size + col)));
      return;
    }
    const previous = row > 0 ? chosen[row - 1] : [];

    for (const cols of choices) {
      if (cols.some((col) => colCount[col] >= quota)) continue;
      if (cols.some((col) => previous.some((p) => Math.abs(col - p) <= 1))) continue;

      let fits = true;
      for (const col of cols) {
        const region = regionOf[row * size + col];
        regionCount[region]++;
        if (regionCount[region] > quota) fits = false;
      }
      if (fits) {
        for (const col of cols) colCount[col]++;
        if (stillPossible(row + 1)) {
          chosen.push(cols);
          place(row + 1);
          chosen.pop();
        }
        for (const col of cols) colCount[col]--;
      }
      for (const col of cols) regionCount[regionOf[row * size + col]]--;
      if (solutions.length >= limit) return;
    }
  };

  place(0);
  return { count: solutions.length, firstSolution: solutions[0] ?? null, solutions };
}

export function hasUniqueSolution(puzzle: Puzzle): boolean {
  return solve(puzzle, 2).count === 1;
}
