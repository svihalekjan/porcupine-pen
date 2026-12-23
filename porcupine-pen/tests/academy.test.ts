/**
 * Academy lessons: every answer must be correct, complete and really follow
 * from the technique the lesson teaches.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { isStepDone, LESSONS, NEW_STEP, stepBoard, stepFocus, tapStep, type LessonStep } from '@/core/academy';
import { excludedCells } from '@/core/assist';
import { groupCells, type GroupRef } from '@/core/explain';
import { resolveLevel } from '@/core/levelRegistry';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import type { Puzzle } from '@/core/types';

import { boardWith } from './helpers';

const puzzleOf = (step: LessonStep) => createPuzzle(resolveLevel(step.levelId)!);
const stepsOf = (id: string) => LESSONS.find((l) => l.id === id)!.steps;
const sorted = (cells: Iterable<number>) => [...cells].sort((a, b) => a - b);

/** Cells of a group that can still take a porcupine. */
function open(puzzle: Puzzle, porcupines: readonly number[], group: GroupRef): number[] {
  const excluded = excludedCells(puzzle, boardWith(puzzle.cellCount, porcupines));
  return groupCells(puzzle, group).filter((c) => !excluded.has(c) && !porcupines.includes(c));
}

/** Groups without a porcupine that have exactly `count` open cells. */
function groupsWithOpen(puzzle: Puzzle, porcupines: readonly number[], count: number, kinds: GroupRef['kind'][]) {
  return kinds
    .flatMap((kind) => Array.from({ length: puzzle.size }, (_, index) => ({ kind, index })))
    .filter((g) => !groupCells(puzzle, g).some((c) => porcupines.includes(c)))
    .filter((g) => open(puzzle, porcupines, g).length === count);
}

describe('academy lessons', () => {
  test('answers agree with the solution (except on purpose, in a "what if")', () => {
    for (const step of LESSONS.flatMap((l) => l.steps)) {
      const solution = solve(puzzleOf(step), 1).firstSolution!;
      if (step.whatIf) continue;
      assert.ok(step.porcupines.every((c) => solution.includes(c)), step.prompt);
      for (const cell of step.targets) assert.equal(solution.includes(cell), step.action === 'place', step.prompt);
    }
  });

  test('Last spot: one group has one open cell, and no other does', () => {
    for (const step of stepsOf('last-spot')) {
      const puzzle = puzzleOf(step);
      const groups = groupsWithOpen(puzzle, step.porcupines, 1, ['pen', 'row', 'column']);
      assert.equal(groups.length, 1, step.levelId);
      if (step.focus.length > 0) assert.deepEqual(groups, step.focus);
      assert.deepEqual(open(puzzle, step.porcupines, groups[0]), step.targets);
    }
  });

  test('No room: the answers are all cells that empty the pen, and only those', () => {
    for (const step of stepsOf('no-room')) {
      const puzzle = puzzleOf(step);
      const [pen] = step.focus;
      const inside = groupCells(puzzle, pen);
      const blocking = Array.from({ length: puzzle.cellCount }, (_, c) => c).filter(
        (c) => !inside.includes(c) && open(puzzle, [c], pen).length === 0,
      );
      assert.deepEqual(blocking, step.targets);
    }
  });

  test('Fence: exactly one pair of pens fills those lines; the answers are the rest of them', () => {
    for (const step of stepsOf('fence')) {
      const puzzle = puzzleOf(step);
      const fences: { pens: number[]; rest: number[] }[] = [];
      for (const lineOf of [puzzle.rowOf, puzzle.colOf]) {
        for (let a = 0; a < puzzle.size; a++) {
          for (let b = a + 1; b < puzzle.size; b++) {
            const inner = [a, b].flatMap((index) => groupCells(puzzle, { kind: 'pen', index }));
            const lines = new Set(inner.map((c) => lineOf[c]));
            if (lines.size !== 2) continue;
            const rest = lineOf.flatMap((l, c) => (lines.has(l) && !inner.includes(c) ? [c] : []));
            fences.push({ pens: [a, b], rest });
          }
        }
      }
      const match = fences.filter((f) => String(f.rest) === String(step.targets));
      assert.equal(match.length, 1, step.levelId);
      if (step.focus[0].kind === 'pen') {
        assert.deepEqual(match[0].pens, step.focus.map((g) => g.index));
      } else {
        // The two lines themselves are highlighted.
        const cells = step.focus.flatMap((g) => groupCells(puzzle, g));
        const inPens = match[0].pens.flatMap((index) => groupCells(puzzle, { kind: 'pen', index }));
        assert.deepEqual(sorted(cells), sorted([...inPens, ...step.targets]));
      }
    }
  });

  test('Follow-through: the idea forces one porcupine, which leaves a pen without room', () => {
    const steps = stepsOf('follow-through');
    for (let i = 0; i < steps.length; i += 3) {
      const [idea, forced, takeBack] = steps.slice(i, i + 3);
      const puzzle = puzzleOf(idea);
      const [first] = idea.targets;
      assert.ok(!solve(puzzle, 1).firstSolution!.includes(first));
      assert.deepEqual(forced.porcupines, [first]);
      assert.equal(groupsWithOpen(puzzle, [first], 0, ['pen']).length, 0, 'not a dead end right away');
      const pens = groupsWithOpen(puzzle, [first], 1, ['pen']);
      assert.equal(pens.length, 1);
      if (forced.focus.length > 0) assert.deepEqual(pens, forced.focus);
      assert.deepEqual(open(puzzle, [first], pens[0]), forced.targets);
      assert.deepEqual(takeBack.porcupines, [first, ...forced.targets]);
      const dead = groupsWithOpen(puzzle, takeBack.porcupines, 0, ['pen']);
      assert.equal(dead.length, 1);
      if (takeBack.focus.length > 0) assert.deepEqual(dead, takeBack.focus);
      assert.deepEqual(takeBack.targets, [first]);
    }
  });

  test('playing: wrong taps are counted, right ones finish the step', () => {
    for (const step of LESSONS.flatMap((l) => l.steps)) {
      const puzzle = puzzleOf(step);
      const wrong = Array.from({ length: puzzle.cellCount }, (_, c) => c).find((c) => !step.targets.includes(c))!;
      let state = tapStep(puzzle, step, NEW_STEP, wrong);
      assert.equal(state.misses, 1);
      assert.deepEqual(stepBoard(puzzle, step, state), boardWith(puzzle.cellCount, step.porcupines));
      for (const cell of step.targets) {
        assert.equal(isStepDone(step, state), false);
        state = tapStep(puzzle, step, state, cell);
        assert.equal(tapStep(puzzle, step, state, cell), state, 'tapping again changes nothing');
      }
      assert.equal(isStepDone(step, state), true);
      const board = stepBoard(puzzle, step, state);
      for (const cell of step.targets) assert.equal(board[cell], step.action === 'place' ? 'porcupine' : 'marked');
      if (step.action === 'takeBack') assert.ok(!board.includes('porcupine'));
      assert.deepEqual(sorted(state.found), sorted(step.targets));
    }
  });

  test('something is always highlighted, at the latest after a wrong tap', () => {
    for (const step of LESSONS.flatMap((l) => l.steps)) {
      const missed = { ...NEW_STEP, misses: 1 };
      assert.ok(step.showAnswer || stepFocus(step, missed).length > 0, step.prompt);
      assert.equal(stepFocus(step, NEW_STEP).length > 0, !step.searchFirst && step.focus.length > 0);
      assert.deepEqual(stepFocus(step, { ...NEW_STEP, found: step.targets }), []);
    }
  });
});
