import { mulberry32, randomInt, shuffled, type Random } from './prng';
import { createPuzzle } from './puzzle';
import { solve } from './solver';
import type { LevelDefinition } from './types';

export interface GenerateOptions {
  readonly size: number;
  readonly seed: number;
  readonly id?: string;
  readonly name?: string;
  /** Give up after this many fresh layouts. */
  readonly maxAttempts?: number;
}

/**
 * Generates a level with exactly one solution, deterministically from `seed`.
 *
 * Each attempt:
 * 1. Picks a random valid porcupine placement (one per row and column, none
 *    touching). This becomes the intended solution.
 * 2. Seeds one region at each porcupine and grows the regions outward at random
 *    until every cell is claimed. Growing from a seed keeps every region connected.
 * 3. Repairs the layout until the intended solution is the only one (see `repair`).
 *
 * Returns null if no unique layout was found within `maxAttempts`.
 */
export function generateLevel(options: GenerateOptions): LevelDefinition | null {
  const { size, seed, maxAttempts = 2000 } = options;
  const random = mulberry32(seed);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const columns = randomPlacement(random, size);
    if (!columns) continue;
    const seeds = new Set(columns.map((col, row) => row * size + col));
    const regions = growRegions(random, size, columns);
    if (repair(random, size, regions, seeds)) {
      return {
        id: options.id ?? `gen-${size}-${seed}`,
        name: options.name ?? `${size}×${size}`,
        size,
        regions,
      };
    }
  }
  return null;
}

/**
 * Removes competing solutions by moving single cells between pens.
 *
 * Take any solution other than the intended one. Each of its porcupines sits in
 * a different pen, so moving one of those cells into a neighbouring pen gives
 * that pen two of its porcupines, and the competing solution breaks.
 *
 * The intended solution survives every move, because seed cells never move and
 * each pen keeps its seed. A move is only made if the pen it leaves stays
 * connected. Gives up after a bounded number of moves; the caller then starts over.
 *
 * Mutates `regions`. Returns true once the intended solution is the only one.
 */
function repair(random: Random, size: number, regions: number[], seeds: ReadonlySet<number>): boolean {
  const maxMoves = size * size;
  for (let move = 0; move <= maxMoves; move++) {
    const { solutions } = solve(
      createPuzzle({ id: 'candidate', name: '', size, regions }),
      2,
    );
    const rival = solutions.find((solution) => solution.some((cell) => !seeds.has(cell)));
    if (!rival) return solutions.length === 1;
    if (move === maxMoves) return false;

    const candidates: [cell: number, toRegion: number][] = [];
    for (const cell of rival) {
      if (seeds.has(cell) || !staysConnectedWithout(size, regions, cell)) continue;
      for (const n of orthogonalNeighbours(cell, size)) {
        if (regions[n] !== regions[cell]) candidates.push([cell, regions[n]]);
      }
    }
    if (candidates.length === 0) return false;
    const [cell, toRegion] = candidates[randomInt(random, candidates.length)];
    regions[cell] = toRegion;
  }
  return false;
}

/** True if `cell`'s region is still one connected area once `cell` is removed. */
function staysConnectedWithout(size: number, regions: readonly number[], cell: number): boolean {
  const region = regions[cell];
  const members = regions.flatMap((r, i) => (r === region && i !== cell ? [i] : []));
  if (members.length === 0) return false;
  const seen = new Set([members[0]]);
  const queue = [members[0]];
  while (queue.length > 0) {
    const current = queue.pop()!;
    for (const n of orthogonalNeighbours(current, size)) {
      if (n !== cell && regions[n] === region && !seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  return seen.size === members.length;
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
