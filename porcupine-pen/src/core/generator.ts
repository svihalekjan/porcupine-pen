import { gradePuzzle } from './grader';
import { mulberry32, randomInt, shuffled, type Random } from './prng';
import { createPuzzle } from './puzzle';
import { solve } from './solver';
import type { Difficulty, LevelDefinition, Quota } from './types';

export interface GenerateOptions {
  readonly size: number;
  readonly seed: number;
  /** Porcupines per row, column and pen. Default 1 (Classic). */
  readonly quota?: Quota;
  /**
   * Keep generating until the grader agrees on this difficulty. If none matches
   * within `maxAttempts`, the closest fair puzzle found is returned, labelled
   * with its real difficulty.
   */
  readonly difficulty?: Difficulty;
  readonly id?: string;
  readonly name?: string;
  /** Give up after this many fresh layouts. */
  readonly maxAttempts?: number;
}

const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

/**
 * Generates a level with exactly one solution, deterministically from `seed`.
 *
 * Each attempt:
 * 1. Picks a random valid porcupine placement: `quota` per row and column,
 *    none touching. This becomes the intended solution.
 * 2. Builds pens around it, each holding exactly `quota` of those porcupines
 *    and forming one connected area (see `buildRegions`).
 * 3. Repairs the layout until the intended solution is the only one (see `repair`).
 * 4. If a difficulty was requested, grades the result and keeps searching
 *    until it matches.
 *
 * Returns null if no unique layout was found within `maxAttempts`.
 */
export function generateLevel(options: GenerateOptions): LevelDefinition | null {
  const { size, seed, quota = 1, difficulty } = options;
  const maxAttempts = options.maxAttempts ?? (difficulty ? 300 : 2000);
  const random = mulberry32(seed);
  const base = {
    id: options.id ?? `gen-${size}-${seed}`,
    name: options.name ?? `${size}×${size}`,
    size,
    ...(quota === 1 ? {} : { quota }),
  };

  let closest: LevelDefinition | null = null;
  let closestDistance = Infinity;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = randomPlacement(random, size, quota);
    if (!solution) continue;
    const seeds = new Set(solution);
    const regions = buildRegions(random, size, quota, solution);
    if (!regions || !repair(random, size, quota, regions, seeds)) continue;
    if (!difficulty) return { ...base, regions };

    const grade = gradePuzzle(createPuzzle({ ...base, regions }));
    if (!grade) continue; // needs guessing: not a fair puzzle
    const level: LevelDefinition = { ...base, regions, difficulty: grade };
    if (grade === difficulty) return level;
    const distance = Math.abs(DIFFICULTY_RANK[grade] - DIFFICULTY_RANK[difficulty]);
    if (distance < closestDistance) {
      closest = level;
      closestDistance = distance;
    }
  }
  return closest;
}

/**
 * Random intended solution as flat cell indices: `quota` per row and per
 * column, none touching (not even within a row).
 */
export function randomPlacement(random: Random, size: number, quota: Quota): number[] | null {
  if (quota === 1) {
    const columns = randomColumns(random, size);
    return columns ? columns.map((col, row) => row * size + col) : null;
  }

  // Twins: pick a pair of columns per row.
  const colCount = new Array<number>(size).fill(0);
  const rows: number[][] = [];
  const pairs: number[][] = [];
  for (let a = 0; a < size; a++) for (let b = a + 2; b < size; b++) pairs.push([a, b]);

  const place = (row: number): boolean => {
    if (row === size) return true;
    const previous = row > 0 ? rows[row - 1] : [];
    const rowsLeft = size - row - 1;
    for (const pair of shuffled(random, pairs)) {
      if (pair.some((col) => colCount[col] >= 2)) continue;
      if (pair.some((col) => previous.some((p) => Math.abs(col - p) <= 1))) continue;
      for (const col of pair) colCount[col]++;
      // Every column must still be able to reach two.
      if (colCount.every((count) => 2 - count <= rowsLeft)) {
        rows.push(pair);
        if (place(row + 1)) return true;
        rows.pop();
      }
      for (const col of pair) colCount[col]--;
    }
    return false;
  };

  return place(0) ? rows.flatMap((pair, row) => pair.map((col) => row * size + col)) : null;
}

/** Classic placement: one column per row, no shared columns, none touching. */
function randomColumns(random: Random, size: number): number[] | null {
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

/**
 * Builds `size` connected pens, each containing exactly `quota` solution cells.
 *
 * Classic: one pen grows from each solution cell.
 * Twins: a small area grows from each of the 2N solution cells, then
 * neighbouring areas are paired up and merged, two per pen. Returns null if no
 * complete pairing exists (the caller simply tries a new layout).
 */
export function buildRegions(
  random: Random,
  size: number,
  quota: Quota,
  solution: readonly number[],
): number[] | null {
  const areas = growRegions(random, size, solution);
  if (quota === 1) return areas;

  const areaCount = solution.length;
  const adjacent: Set<number>[] = Array.from({ length: areaCount }, () => new Set());
  areas.forEach((area, cell) => {
    for (const n of orthogonalNeighbours(cell, size)) {
      if (areas[n] !== area) adjacent[area].add(areas[n]);
    }
  });

  const partner = new Array<number>(areaCount).fill(-1);
  const match = (): boolean => {
    const first = partner.indexOf(-1);
    if (first === -1) return true;
    for (const other of shuffled(random, [...adjacent[first]])) {
      if (partner[other] !== -1) continue;
      partner[first] = other;
      partner[other] = first;
      if (match()) return true;
      partner[first] = -1;
      partner[other] = -1;
    }
    return false;
  };
  if (!match()) return null;

  // Number the merged pens 0..size-1.
  const penOf = new Array<number>(areaCount).fill(-1);
  let next = 0;
  for (let area = 0; area < areaCount; area++) {
    if (penOf[area] === -1) {
      penOf[area] = next;
      penOf[partner[area]] = next;
      next++;
    }
  }
  return areas.map((area) => penOf[area]);
}

/** Grows one area from each seed cell (area id = seed's position in `seeds`) until the grid is full. */
function growRegions(random: Random, size: number, seeds: readonly number[]): number[] {
  const regions = new Array<number>(size * size).fill(-1);
  seeds.forEach((cell, id) => {
    regions[cell] = id;
  });

  let unassigned = size * size - seeds.length;
  while (unassigned > 0) {
    // Pick a random area, then a random unclaimed neighbour of it.
    const region = randomInt(random, seeds.length);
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

/**
 * Removes competing solutions by moving single cells between pens.
 *
 * Take any solution other than the intended one. Each pen holds exactly
 * `quota` of its porcupines, so moving one of those cells into a neighbouring
 * pen gives that pen one too many, and the competing solution breaks.
 *
 * The intended solution survives every move, because its cells (the seeds)
 * never move. A move is only made if the pen it leaves stays connected. Gives
 * up after a bounded number of moves; the caller then starts over.
 *
 * Mutates `regions`. Returns true once the intended solution is the only one.
 */
function repair(
  random: Random,
  size: number,
  quota: Quota,
  regions: number[],
  seeds: ReadonlySet<number>,
): boolean {
  const maxMoves = size * size;
  for (let move = 0; move <= maxMoves; move++) {
    const { solutions } = solve(createPuzzle({ id: 'candidate', name: '', size, quota, regions }), 2);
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
export function staysConnectedWithout(size: number, regions: readonly number[], cell: number): boolean {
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

export function orthogonalNeighbours(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const result: number[] = [];
  if (row > 0) result.push(index - size);
  if (row < size - 1) result.push(index + size);
  if (col > 0) result.push(index - 1);
  if (col < size - 1) result.push(index + 1);
  return result;
}
