/**
 * The generator of the big Twins lists (scripts/twinsGenerator.ts) and the quick solver.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { solveFast } from '@/core/fastSolver';
import { gradePuzzle } from '@/core/grader';
import { generateLevel } from '@/core/generator';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { generateBigTwins } from '../scripts/twinsGenerator';
import { pensAreConnected } from './helpers';

describe('big Twins generator', () => {
  test('the quick solver finds the same solutions as the game', () => {
    const sorted = (solutions: readonly (readonly number[])[]) => solutions.map((s) => s.join()).sort();
    for (let seed = 1; seed <= 20; seed++) {
      // Moving one cell to another pen often adds solutions.
      const regions = [...generateLevel({ size: 9, seed, quota: 2 })!.regions];
      regions[seed * 3] = regions[seed * 3 + 1];
      const puzzle = createPuzzle({ id: '', name: '', size: 9, quota: 2, regions });
      assert.deepEqual(sorted(solveFast(puzzle, 1e6).solutions), sorted(solve(puzzle, 1e6).solutions), `seed ${seed}`);
    }
  });

  test('makes fair puzzles with one solution, the same ones every time', () => {
    for (const [size, seed] of [[10, 1], [10, 2], [11, 1], [11, 2], [12, 1]]) {
      const level = generateBigTwins(size, seed);
      const puzzle = createPuzzle(level);
      assert.equal(solve(puzzle, 2).count, 1);
      assert.equal(new Set(level.regions).size, size);
      assert.ok(pensAreConnected(level.regions, size));
      assert.equal(gradePuzzle(puzzle), level.difficulty);
      assert.deepEqual(generateBigTwins(size, seed), level);
    }
  });
});
