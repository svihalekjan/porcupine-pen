import type { Board, CellIndex, LevelDefinition, Puzzle } from './types';

/** Builds the lookup tables for a level. Throws if the level is malformed. */
export function createPuzzle(level: LevelDefinition): Puzzle {
  const { size, regions } = level;
  const cellCount = size * size;
  if (regions.length !== cellCount) {
    throw new Error(`Level ${level.id}: expected ${cellCount} cells, got ${regions.length}`);
  }
  const rowOf: number[] = [];
  const colOf: number[] = [];
  for (let i = 0; i < cellCount; i++) {
    rowOf.push(Math.floor(i / size));
    colOf.push(i % size);
  }
  return { level, size, quota: level.quota ?? 1, cellCount, rowOf, colOf, regionOf: regions };
}

/**
 * Parses a compact text layout into region ids, e.g.
 * `['AAB', 'ACB', 'CCB']` → regions 0 (A), 1 (B), 2 (C).
 * Letters are numbered in alphabetical order.
 */
export function regionsFromRows(rows: readonly string[]): number[] {
  const letters = [...new Set(rows.join(''))].sort();
  const idOf = new Map(letters.map((letter, id) => [letter, id]));
  return rows.flatMap((row) => [...row].map((letter) => idOf.get(letter) ?? -1));
}

export function createEmptyBoard(size: number): Board {
  return new Array<Board[number]>(size * size).fill('empty');
}

/** Flat indices of every porcupine on the board. */
export function porcupinesOf(board: Board): CellIndex[] {
  const result: CellIndex[] = [];
  board.forEach((state, index) => {
    if (state === 'porcupine') result.push(index);
  });
  return result;
}

/** True when two cells touch, orthogonally or diagonally. */
export function areAdjacent(puzzle: Puzzle, a: CellIndex, b: CellIndex): boolean {
  if (a === b) return false;
  return (
    Math.abs(puzzle.rowOf[a] - puzzle.rowOf[b]) <= 1 &&
    Math.abs(puzzle.colOf[a] - puzzle.colOf[b]) <= 1
  );
}

/** True if anything was placed or crossed out: the puzzle was started. */
export function hasMoves(board: Board): boolean {
  return board.some((cell) => cell !== 'empty');
}
