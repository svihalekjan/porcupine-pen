/** The Underpass trial: levels whose pens can have two parts joined by an underpass. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { MAX_TUNNELS, penParts, tunnelsOf } from '@/core/burrows';
import { applyExplanation, explainNextStep } from '@/core/explain';
import { gradePuzzle } from '@/core/grader';
import { generateBurrowLevel } from '@/core/burrowGenerator';
import { LEGACY_PACK_DATA } from '@/core/legacyPackData';
import { levelInfo, migrateLevelId, resolveLevel } from '@/core/levelRegistry';
import { DIFFICULTIES, MODES, packLevelId } from '@/core/packs';
import { createEmptyBoard, createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { computeStats } from '@/core/stats';
import type { Board } from '@/core/types';
import { isSolved } from '@/core/validator';

import { samePartition } from './helpers';

// The first levels of every list, and some spread over the rest.
const puzzles = MODES.burrows.packSizes.flatMap((size) =>
  DIFFICULTIES.flatMap((difficulty) =>
    [1, 2, 3, 250, 500, 1000].map((n) => createPuzzle(resolveLevel(packLevelId('burrows', size, difficulty, n))!)),
  ),
);

describe('burrows', () => {
  test('every level has one solution, its difficulty, and split pens', () => {
    for (const puzzle of puzzles) {
      const { id, difficulty } = puzzle.level;
      const { size, regionOf } = puzzle;
      assert.equal(regionOf.length, size * size, id);
      assert.equal(new Set(regionOf).size, size, id);
      assert.equal(solve(puzzle, 2).count, 1, id);
      assert.equal(gradePuzzle(puzzle), difficulty, id);
      const parts = [...Array(size).keys()].map((pen) => penParts(regionOf, size, pen).length);
      assert.ok(parts.every((n) => n === 1 || n === 2), id);
      const split = parts.filter((n) => n === 2).length;
      assert.ok(split >= 1 && split <= MAX_TUNNELS, id);
      assert.equal(tunnelsOf(puzzle).length, split, id);
    }
  });

  test('an underpass joins the two parts of its pen; normal boards have none', () => {
    for (const puzzle of puzzles) {
      for (const { pen, from, to } of tunnelsOf(puzzle)) {
        const [first, second] = penParts(puzzle.regionOf, puzzle.size, pen);
        assert.ok(first.includes(from) && second.includes(to));
      }
    }
    assert.deepEqual(tunnelsOf(createPuzzle(resolveLevel('classic-7-hard-1')!)), []);
  });

  test('tunnels are drawn inside the board', () => {
    for (const puzzle of puzzles) {
      for (const { curve } of tunnelsOf(puzzle)) {
        for (const i of [0, 2]) assert.ok([curve[i].x, curve[i].y].every((v) => v > 0 && v < puzzle.size));
        const middle = (axis: 'x' | 'y') => (curve[0][axis] + 2 * curve[1][axis] + curve[2][axis]) / 4;
        assert.ok(middle('x') > 0 && middle('x') < puzzle.size && middle('y') > 0 && middle('y') < puzzle.size, puzzle.level.id);
      }
    }
  });

  test('hints alone solve every level', () => {
    for (const puzzle of puzzles) {
      let board: Board = createEmptyBoard(puzzle.size);
      for (let step = 0; step < 200 && !isSolved(puzzle, board); step++) {
        const explanation = explainNextStep(puzzle, board);
        assert.notEqual(explanation.kind, 'reveal', `${puzzle.level.id} needs no guessing`);
        board = applyExplanation(board, explanation);
      }
      assert.ok(isSolved(puzzle, board), puzzle.level.id);
    }
  });

  test('the ten trial levels are the first ones of their lists', () => {
    const trial = Object.entries(LEGACY_PACK_DATA)
      .filter(([pack]) => pack.startsWith('burrows'))
      .flatMap(([, levels]) => levels);
    assert.equal(trial.length, 10);
    trial.forEach(([digits], i) => {
      assert.ok(samePartition(resolveLevel(`burrows-${i + 1}`)!.regions, [...digits].map(Number)), `burrows-${i + 1}`);
    });
    assert.equal(migrateLevelId('burrows-5'), 'burrows-6-hard-1');
    assert.deepEqual(levelInfo('burrows-5'), { kind: 'pack', mode: 'burrows', size: 6, difficulty: 'hard', number: 1 });
    for (const bad of ['burrows-0', 'burrows-11', 'burrows-01', 'burrows-x', 'burrows-5-easy-1', 'endless-burrows-10-easy-1']) {
      assert.equal(resolveLevel(bad), null, bad);
    }
  });

  test('the generator is deterministic and hits the wanted difficulty', () => {
    for (const size of MODES.burrows.endlessSizes) {
      for (const difficulty of DIFFICULTIES) {
        const level = generateBurrowLevel({ size, seed: 11, difficulty })!;
        assert.equal(level.difficulty, difficulty);
        assert.deepEqual(level, generateBurrowLevel({ size, seed: 11, difficulty }));
        assert.ok(tunnelsOf(createPuzzle(level)).length > 0);
      }
    }
  });

  test('counted in the statistics', () => {
    const stats = computeStats({ completed: { 'burrows-6-easy-1': { bestMs: 1, hintsUsed: 0 } }, endless: {} });
    assert.equal(stats.solved, 1);
    assert.equal(stats.byMode.burrows.levels[0].by.easy.solved, 1);
  });
});
