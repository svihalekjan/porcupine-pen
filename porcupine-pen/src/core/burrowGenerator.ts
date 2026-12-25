import { penParts } from './burrows';
import type { GenerateOptions } from './generator';
import { gradePuzzle } from './grader';
import { mulberry32, randomInt, shuffled, type Random } from './prng';
import { createPuzzle } from './puzzle';
import { solve } from './solver';
import type { Difficulty, LevelDefinition } from './types';

/**
 * Generates Burrows levels: some pens are split into two parts joined by a
 * tunnel. Separate from generator.ts, because changing that one would change
 * saved endless puzzles. The same goes for this file: any change to the order
 * of random numbers gives saved Burrows endless puzzles another layout.
 */

const MIN_PART = 2;
/** Rows or columns from one part to the other: at least two cells between them. */
const MIN_DISTANCE = 3;
const RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

/** Same contract as `generateLevel`: deterministic, and the closest difficulty if none matches. */
export function generateBurrowLevel(options: Omit<GenerateOptions, 'quota'>): LevelDefinition | null {
  const { size, seed, difficulty, maxAttempts = 1000 } = options;
  const random = mulberry32(seed);
  const base = { id: options.id ?? `burrows-${size}-${seed}`, name: options.name ?? `${size}×${size}`, size };
  // One or two tunnels on small boards, two or three (MAX_TUNNELS) from 8×8.
  const tunnels = (size >= 8 ? 2 : 1) + randomInt(random, 2);

  let closest: LevelDefinition | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Pens 0..tunnels-1 are the split ones; shuffling makes them any of the porcupines' pens.
    const solution = shuffled(random, placement(random, size));
    const regions = grow(random, size, solution, tunnels);
    if (!regions || !repair(random, size, regions, solution, tunnels)) continue;
    const grade = gradePuzzle(createPuzzle({ ...base, regions }));
    if (!grade) continue; // needs guessing
    const distance = (d: Difficulty) => (difficulty ? Math.abs(RANK[d] - RANK[difficulty]) : 0);
    if (closest?.difficulty && distance(grade) >= distance(closest.difficulty)) continue;
    // A tunnel that changes nothing would only be decoration.
    if (!everyTunnelMatters(regions, size, tunnels)) continue;
    // Number the pens in reading order, like the bundled levels.
    const order = [...new Set(regions)];
    closest = { ...base, difficulty: grade, regions: regions.map((pen) => order.indexOf(pen)) };
    if (distance(grade) === 0) return closest;
  }
  return closest;
}

/** One porcupine per row and column, none touching. */
function placement(random: Random, size: number): number[] {
  for (;;) {
    const columns = shuffled(random, [...Array(size).keys()]);
    if (columns.every((col, row) => row === 0 || Math.abs(col - columns[row - 1]) > 1)) {
      return columns.map((col, row) => row * size + col);
    }
  }
}

function neighbours(cell: number, size: number): number[] {
  const col = cell % size;
  const result: number[] = [];
  if (cell >= size) result.push(cell - size);
  if (cell < size * (size - 1)) result.push(cell + size);
  if (col > 0) result.push(cell - 1);
  if (col < size - 1) result.push(cell + 1);
  return result;
}

function farApart(a: number, b: number, size: number): boolean {
  const rows = Math.abs(Math.floor(a / size) - Math.floor(b / size));
  return Math.max(rows, Math.abs((a % size) - (b % size))) >= MIN_DISTANCE;
}

/** Grows an area from each porcupine, plus a second one for each split pen, until the board is full. */
function grow(random: Random, size: number, solution: readonly number[], tunnels: number): number[] | null {
  const free = shuffled(random, [...Array(size * size).keys()].filter((cell) => !solution.includes(cell)));
  const seeds = [...solution];
  for (let pen = 0; pen < tunnels; pen++) {
    const cell = free.find((c) => !seeds.includes(c) && farApart(c, solution[pen], size));
    if (cell === undefined) return null;
    seeds.push(cell);
  }
  /** The other part of the same pen. */
  const partner = (area: number) => (area >= size ? area - size : area < tunnels ? area + size : -1);
  const areaOf = new Array<number>(size * size).fill(-1);
  const cells = seeds.map((cell, area) => {
    areaOf[cell] = area;
    return [cell];
  });
  let growing = [...cells.keys()];
  let left = size * size - seeds.length;
  while (left > 0) {
    if (growing.length === 0) return null;
    const area = growing[randomInt(random, growing.length)];
    const other = cells[partner(area)] ?? [];
    const options = cells[area].flatMap((cell) =>
      neighbours(cell, size).filter((n) => areaOf[n] === -1 && other.every((o) => farApart(n, o, size))),
    );
    if (options.length === 0) {
      // Free cells only become fewer and parts only bigger, so this area is finished.
      growing = growing.filter((a) => a !== area);
      continue;
    }
    const cell = options[randomInt(random, options.length)];
    areaOf[cell] = area;
    cells[area].push(cell);
    left--;
  }
  if (cells.some((part, area) => partner(area) >= 0 && part.length < MIN_PART)) return null;
  return areaOf.map((area) => (area < size ? area : area - size));
}

/** One connected area, or two big enough and far enough apart. */
function wellShaped(regions: readonly number[], size: number, pen: number, tunnels: number): boolean {
  const parts = penParts(regions, size, pen);
  if (pen >= tunnels) return parts.length === 1;
  return (
    parts.length === 2 &&
    parts.every((part) => part.length >= MIN_PART) &&
    parts[0].every((a) => parts[1].every((b) => farApart(a, b, size)))
  );
}

/** Moves single cells to neighbouring pens until only the intended solution is left (as in generator.ts). */
function repair(random: Random, size: number, regions: number[], solution: readonly number[], tunnels: number): boolean {
  for (let move = 0; move <= size * size; move++) {
    const { solutions } = solve(createPuzzle({ id: 'candidate', name: '', size, regions }), 2);
    const rival = solutions.find((s) => s.some((cell) => !solution.includes(cell)));
    if (!rival) return solutions.length === 1;
    const options: [cell: number, pen: number][] = [];
    for (const cell of rival) {
      if (solution.includes(cell)) continue;
      const from = regions[cell];
      for (const pen of new Set(neighbours(cell, size).map((n) => regions[n]))) {
        if (pen === from) continue;
        regions[cell] = pen;
        if (wellShaped(regions, size, from, tunnels) && wellShaped(regions, size, pen, tunnels)) options.push([cell, pen]);
        regions[cell] = from;
      }
    }
    if (options.length === 0) return false;
    const [cell, pen] = options[randomInt(random, options.length)];
    regions[cell] = pen;
  }
  return false;
}

/** Whether there would be more solutions if nobody said that two parts belong together, for each tunnel. */
export function everyTunnelMatters(regions: readonly number[], size: number, tunnels: number): boolean {
  for (let pen = 0; pen < tunnels; pen++) if (solutionsWithoutTunnel(regions, size, pen) < 2) return false;
  return true;
}

/** Solutions (up to 2) when `pen` may hold any number of porcupines. */
function solutionsWithoutTunnel(regions: readonly number[], size: number, pen: number): number {
  let count = 0;
  const columns: number[] = [];
  const pens = new Set<number>();
  const place = (row: number): void => {
    if (row === size) {
      count++;
      return;
    }
    for (let col = 0; col < size && count < 2; col++) {
      const id = regions[row * size + col];
      if (columns.includes(col) || (row > 0 && Math.abs(col - columns[row - 1]) <= 1)) continue;
      if (id !== pen && pens.has(id)) continue;
      columns.push(col);
      if (id !== pen) pens.add(id);
      place(row + 1);
      columns.pop();
      if (id !== pen) pens.delete(id);
    }
  };
  place(0);
  return count;
}
