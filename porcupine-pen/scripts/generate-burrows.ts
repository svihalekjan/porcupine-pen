/**
 * Makes the Burrows trial levels (pens split into two parts joined by a
 * tunnel) and writes src/core/pool/burrows.ts:
 *
 *   npx tsx scripts/generate-burrows.ts
 *
 * Separate from core/generator.ts on purpose: that one must never change, or
 * saved endless puzzles would get another layout. Running this again gives the
 * same levels.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { penParts } from '../src/core/burrows';
import { gradePuzzle } from '../src/core/grader';
import { mulberry32, randomInt, shuffled, type Random } from '../src/core/prng';
import { createPuzzle } from '../src/core/puzzle';
import { solve } from '../src/core/solver';
import type { Difficulty } from '../src/core/types';

interface Wanted {
  readonly size: number;
  readonly tunnels: number;
  readonly difficulty: Difficulty;
  /** Whether the porcupine lives in the smaller part of (one of) the split pens. */
  readonly inSmallPart: boolean;
}

const PLAN: readonly Wanted[] = [
  { size: 6, tunnels: 1, difficulty: 'easy', inSmallPart: false },
  { size: 6, tunnels: 1, difficulty: 'easy', inSmallPart: true },
  { size: 6, tunnels: 1, difficulty: 'medium', inSmallPart: true },
  { size: 6, tunnels: 2, difficulty: 'medium', inSmallPart: false },
  { size: 6, tunnels: 2, difficulty: 'hard', inSmallPart: true },
  { size: 7, tunnels: 1, difficulty: 'easy', inSmallPart: true },
  { size: 7, tunnels: 1, difficulty: 'medium', inSmallPart: false },
  { size: 7, tunnels: 2, difficulty: 'medium', inSmallPart: true },
  { size: 7, tunnels: 2, difficulty: 'hard', inSmallPart: false },
  { size: 7, tunnels: 2, difficulty: 'hard', inSmallPart: true },
];

const MIN_PART = 2;
/** Rows or columns from one part to the other: at least two cells between them. */
const MIN_DISTANCE = 3;

function neighbours(cell: number, size: number): number[] {
  const col = cell % size;
  return [cell - size, cell + size, ...(col > 0 ? [cell - 1] : []), ...(col < size - 1 ? [cell + 1] : [])].filter(
    (n) => n >= 0 && n < size * size,
  );
}

function placement(random: Random, size: number): number[] {
  for (;;) {
    const columns = shuffled(random, [...Array(size).keys()]);
    if (columns.every((col, row) => row === 0 || Math.abs(col - columns[row - 1]) > 1)) {
      return columns.map((col, row) => row * size + col);
    }
  }
}

/** Grows one area per porcupine plus one extra area for each split pen. */
function grow(random: Random, size: number, solution: readonly number[], tunnels: number): number[] | null {
  const taken = new Set(solution);
  const free = shuffled(random, [...Array(size * size).keys()].filter((cell) => !taken.has(cell)));
  const seeds = [...solution, ...free.slice(0, tunnels)];
  // The extra areas belong to pens 0..tunnels-1; the porcupines' order is shuffled by the caller.
  const penOf = (area: number) => (area < size ? area : area - size);
  const area = new Array<number>(size * size).fill(-1);
  seeds.forEach((cell, id) => (area[cell] = id));
  let left = size * size - seeds.length;
  for (let tries = 0; left > 0; tries++) {
    if (tries > 5000) return null;
    const id = randomInt(random, seeds.length);
    const options = area.flatMap((a, cell) =>
      a === id
        ? neighbours(cell, size).filter(
            (n) =>
              area[n] === -1 &&
              // The two parts of a pen must not grow together.
              neighbours(n, size).every((m) => area[m] === -1 || area[m] === id || penOf(area[m]) !== penOf(id)),
          )
        : [],
    );
    if (options.length === 0) continue;
    area[options[randomInt(random, options.length)]] = id;
    left--;
  }
  return area.map(penOf);
}

function wellShaped(regions: readonly number[], size: number, tunnels: number): boolean {
  for (let pen = 0; pen < size; pen++) {
    const parts = penParts(regions, size, pen);
    if (parts.length !== (pen < tunnels ? 2 : 1)) return false;
    if (parts.length === 1) continue;
    if (parts.some((part) => part.length < MIN_PART)) return false;
    for (const a of parts[0]) {
      for (const b of parts[1]) {
        const rows = Math.abs(Math.floor(a / size) - Math.floor(b / size));
        if (Math.max(rows, Math.abs((a % size) - (b % size))) < MIN_DISTANCE) return false;
      }
    }
  }
  return true;
}

const puzzleOf = (regions: readonly number[], size: number) => createPuzzle({ id: 'burrow', name: '', size, regions });

/** Moves single cells to neighbouring pens until only the intended solution is left (as in core/generator.ts). */
function repair(random: Random, size: number, regions: number[], solution: readonly number[], tunnels: number): boolean {
  const seeds = new Set(solution);
  for (let move = 0; move <= size * size; move++) {
    const { solutions } = solve(puzzleOf(regions, size), 2);
    const rival = solutions.find((s) => s.some((cell) => !seeds.has(cell)));
    if (!rival) return solutions.length === 1;
    const options: number[][] = [];
    for (const cell of rival) {
      if (seeds.has(cell)) continue;
      for (const n of neighbours(cell, size)) {
        if (regions[n] === regions[cell]) continue;
        const next = [...regions];
        next[cell] = regions[n];
        if (wellShaped(next, size, tunnels)) options.push(next);
      }
    }
    if (options.length === 0) return false;
    options[randomInt(random, options.length)].forEach((pen, cell) => (regions[cell] = pen));
  }
  return false;
}

/** Solutions (up to 2) when nobody says that the two parts of `pen` belong together. */
function solutionsWithoutTunnel(regions: readonly number[], size: number, pen: number): number {
  let count = 0;
  const place = (row: number, columns: number[], pens: number[]): void => {
    if (count > 1) return;
    if (row === size) {
      count++;
      return;
    }
    for (let col = 0; col < size; col++) {
      const id = regions[row * size + col];
      if (columns.includes(col) || (row > 0 && Math.abs(col - columns[row - 1]) <= 1)) continue;
      if (id !== pen && pens.includes(id)) continue;
      place(row + 1, [...columns, col], [...pens, id]);
    }
  };
  place(0, [], []);
  return count;
}

function generate(wanted: Wanted, seed: number): number[] {
  const { size, tunnels, difficulty, inSmallPart } = wanted;
  const random = mulberry32(seed);
  for (;;) {
    const solution = shuffled(random, placement(random, size));
    const regions = grow(random, size, solution, tunnels);
    if (!regions || !wellShaped(regions, size, tunnels)) continue;
    if (!repair(random, size, regions, solution, tunnels)) continue;
    if (gradePuzzle(puzzleOf(regions, size)) !== difficulty) continue;
    const split = [...Array(tunnels).keys()];
    // Every tunnel must matter.
    if (split.some((pen) => solutionsWithoutTunnel(regions, size, pen) < 2)) continue;
    const small = split.some((pen) => {
      const [big, other] = penParts(regions, size, pen);
      return other.length < big.length && other.includes(solution[pen]);
    });
    if (small !== inSmallPart) continue;
    // Number the pens in reading order, like the other bundled levels.
    const order = [...new Set(regions)];
    return regions.map((pen) => order.indexOf(pen));
  }
}

const rows = PLAN.map((wanted, i) => {
  const regions = generate(wanted, 4200 + i);
  console.log(`#${i + 1} ${wanted.size}×${wanted.size} ${wanted.difficulty}, ${wanted.tunnels} tunnel(s)`);
  for (let r = 0; r < wanted.size; r++) {
    console.log('  ' + regions.slice(r * wanted.size, (r + 1) * wanted.size).map((p) => 'ABCDEFG'[p]).join(' '));
  }
  return `  { size: ${wanted.size}, difficulty: '${wanted.difficulty}', regions: '${regions.join('')}' },`;
});
writeFileSync(
  join(__dirname, '..', 'src', 'core', 'pool', 'burrows.ts'),
  `// Generated by scripts/generate-burrows.ts. Do not edit by hand.
import type { Difficulty } from '../types';

export interface BurrowLevel {
  readonly size: number;
  readonly difficulty: Difficulty;
  /** Pen id per cell. (The pool's border encoding can't tell which parts belong together.) */
  readonly regions: string;
}

export const BURROW_LEVELS: readonly BurrowLevel[] = [
${rows.join('\n')}
];
`,
);
