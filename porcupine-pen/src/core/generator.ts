import { mulberry32, randomInt, shuffled, type Random } from './prng';
import { createPuzzle } from './puzzle';
import { hasUniqueSolution } from './solver';
import type { LevelDefinition } from './types';

export interface GenerateOptions {
  readonly size: number;
  readonly seed: number;
  readonly id?: string;
  readonly name?: string;
  /** Give up after this many layouts. Each attempt is cheap (one solver run). */
  readonly maxAttempts?: number;
}

/**
 * Generates a level with exactly one solution, deterministically from `seed`.
 *
 * Each attempt:
 * 1. Picks a random valid porcupine placement (one per row and column, none touching).
 * 2. Seeds one region at each porcupine and grows the regions outward at random
 *    until every cell is claimed. Growing from a seed keeps every region connected.
 * 3. Keeps the layout only if the solver finds exactly one solution.
 *
 * Returns null if no unique layout was found within `maxAttempts`.
 */
export function generateLevel(options: GenerateOptions): LevelDefinition | null {
  const { size, seed, maxAttempts = 20000 } = options;
  const random = mulberry32(seed);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const columns = randomPlacement(random, size);
    if (!columns) continue;
    const regions = growRegions(random, size, columns);
    const level: LevelDefinition = {
      id: options.id ?? `gen-${size}-${seed}`,
      name: options.name ?? `${size}×${size}`,
      size,
      regions,
    };
    if (hasUniqueSolution(createPuzzle(level))) return level;
  }
  return null;
}

/** Random column per row such that no two porcupines share a column or touch. */
function randomPlacement(random: Random, size: number): number[] | null {
  const columns: number[] = [];
  const used = new Array<boolean>(size).fill(false);

  const place = (row: number): boolean => {
    if (row === size) return true;
    for (const col of shuffled(random, [...Array(size).keys()])) {
      if (used[col]) continue;
      if (row > 0 && Math.abs(col - columns[row - 1]) <= 1) continue;
      used[col] = true;
      columns.push(col);
      if (place(row + 1)) return true;
      columns.pop();
      used[col] = false;
    }
    return false;
  };

  return place(0) ? columns : null;
}

/** Grows one region from each porcupine until the grid is full. */
function growRegions(random: Random, size: number, columns: readonly number[]): number[] {
  const regions = new Array<number>(size * size).fill(-1);
  columns.forEach((col, row) => {
    regions[row * size + col] = row;
  });

  let unassigned = size * size - size;
  while (unassigned > 0) {
    // Pick a random region, then a random unclaimed neighbour of it.
    const region = randomInt(random, size);
    const frontier: number[] = [];
    for (let i = 0; i < regions.length; i++) {
      if (regions[i] !== region) continue;
      for (const n of orthogonalNeighbours(i, size)) {
        if (regions[n] === -1) frontier.push(n);
      }
    }
    if (frontier.length === 0) continue;
    regions[frontier[randomInt(random, frontier.length)]] = region;
    unassigned--;
  }
  return regions;
}

function orthogonalNeighbours(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const result: number[] = [];
  if (row > 0) result.push(index - size);
  if (row < size - 1) result.push(index + size);
  if (col > 0) result.push(index - 1);
  if (col < size - 1) result.push(index + 1);
  return result;
}
