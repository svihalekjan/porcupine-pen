/** The Burrows trial: levels whose pens can have two parts joined by a tunnel. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { penParts, tunnelsOf } from '@/core/burrows';
import { applyExplanation, explainNextStep } from '@/core/explain';
import { gradePuzzle } from '@/core/grader';
import { burrowLevelId, isInstant, levelInfo, resolveLevel } from '@/core/levelRegistry';
import { BURROW_LEVELS } from '@/core/pool/burrows';
import { createEmptyBoard, createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { computeStats } from '@/core/stats';
import type { Board } from '@/core/types';
import { isSolved } from '@/core/validator';

const puzzles = BURROW_LEVELS.map((_, i) => createPuzzle(resolveLevel(burrowLevelId(i + 1))!));

describe('burrows', () => {
  test('every level has one solution, its difficulty, and one or two split pens', () => {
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
      assert.ok(split === 1 || split === 2, id);
      assert.equal(tunnelsOf(puzzle).length, split, id);
    }
  });

  test('a tunnel joins the two parts of its pen; normal boards have none', () => {
    for (const puzzle of puzzles) {
      for (const { pen, from, to } of tunnelsOf(puzzle)) {
        const [first, second] = penParts(puzzle.regionOf, puzzle.size, pen);
        assert.ok(first.includes(from) && second.includes(to));
      }
    }
    assert.deepEqual(tunnelsOf(createPuzzle(resolveLevel('classic-7-hard-1')!)), []);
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

  test('ids', () => {
    assert.deepEqual(levelInfo('burrows-1'), { kind: 'burrows', mode: 'classic', size: 6, difficulty: 'easy', number: 1 });
    assert.equal(isInstant('burrows-1'), true);
    for (const bad of ['burrows-0', `burrows-${BURROW_LEVELS.length + 1}`, 'burrows-01', 'burrows-x']) {
      assert.equal(resolveLevel(bad), null, bad);
    }
  });

  test('not part of the statistics', () => {
    assert.equal(computeStats({ completed: { 'burrows-1': { bestMs: 1, hintsUsed: 0 } }, endless: {} }).solved, 0);
  });
});
