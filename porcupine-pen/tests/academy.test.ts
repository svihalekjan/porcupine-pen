/**
 * Academy lessons: every answer must be correct, complete and really follow
 * from the technique the lesson teaches.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { dragStep, isStepDone, lessonById, lessonForHint, LESSONS, NEW_STEP, stepBoard, stepFocus, tapStep, type LessonStep } from '@/core/academy';
import { excludedCells } from '@/core/assist';
import { penParts } from '@/core/burrows';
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

  test('Fence: exactly one set of pens (two, or three for a big fence) fills those lines; the answers are the rest of them', () => {
    const cases = [
      ...stepsOf('fence').map((step) => ({ step, count: 2 })),
      ...stepsOf('big-fence').map((step) => ({ step, count: 3 })),
    ];
    for (const { step, count } of cases) {
      const puzzle = puzzleOf(step);
      const penSets = Array.from({ length: 2 ** puzzle.size }, (_, bits) =>
        Array.from({ length: puzzle.size }, (_, k) => k).filter((k) => bits & (1 << k)),
      ).filter((pens) => pens.length > 0 && pens.length <= count);
      const fences: { pens: number[]; rest: number[] }[] = [];
      for (const lineOf of [puzzle.rowOf, puzzle.colOf]) {
        for (const pens of penSets) {
          const inner = pens.flatMap((index) => groupCells(puzzle, { kind: 'pen', index }));
          const lines = new Set(inner.map((c) => lineOf[c]));
          if (lines.size !== pens.length) continue;
          if (count === 3) assert.equal(pens.length, 3, `${step.levelId}: no smaller fence would do`);
          if (pens.length !== count) continue;
          fences.push({ pens, rest: lineOf.flatMap((l, c) => (lines.has(l) && !inner.includes(c) ? [c] : [])) });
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
    for (let i = 0; i < steps.length; i += 2) {
      const [idea, forced] = steps.slice(i, i + 2);
      const puzzle = puzzleOf(idea);
      const [first] = idea.targets;
      assert.ok(!solve(puzzle, 1).firstSolution!.includes(first));
      assert.deepEqual(forced.porcupines, [first]);
      assert.equal(groupsWithOpen(puzzle, [first], 0, ['pen']).length, 0, 'not a dead end right away');
      const pens = groupsWithOpen(puzzle, [first], 1, ['pen']);
      assert.equal(pens.length, 1);
      if (forced.focus.length > 0) assert.deepEqual(pens, forced.focus);
      assert.deepEqual(open(puzzle, [first], pens[0]), forced.targets);
      const dead = groupsWithOpen(puzzle, [first, ...forced.targets], 0, ['pen']);
      assert.equal(dead.length, 1);
      assert.deepEqual(dead, forced.doneFocus, 'the dead end is shown right away');
    }
  });

  test('playing: wrong taps are counted, right ones finish the step', () => {
    for (const step of LESSONS.flatMap((l) => l.steps)) {
      const puzzle = puzzleOf(step);
      const wrong = Array.from({ length: puzzle.cellCount }, (_, c) => c).find((c) => !step.targets.includes(c))!;
      let state = tapStep(puzzle, step, NEW_STEP, wrong);
      assert.equal(state.misses, 1);
      const start = boardWith(puzzle.cellCount, step.porcupines).map((c, i) => (step.marks?.includes(i) ? 'marked' : c));
      assert.deepEqual(stepBoard(puzzle, step, state), start);
      for (const cell of step.targets) {
        assert.equal(isStepDone(step, state), false);
        state = tapStep(puzzle, step, state, cell);
        assert.equal(tapStep(puzzle, step, state, cell), state, 'tapping again changes nothing');
      }
      assert.equal(isStepDone(step, state), true);
      const board = stepBoard(puzzle, step, state);
      for (const cell of step.targets) assert.equal(board[cell], step.action === 'place' ? 'porcupine' : 'marked');
      assert.deepEqual(sorted(state.found), sorted(step.targets));
    }
  });

  test('something is always highlighted, at the latest after a wrong tap', () => {
    for (const step of LESSONS.flatMap((l) => l.steps)) {
      const missed = { ...NEW_STEP, misses: 1 };
      assert.ok(step.showAnswer || stepFocus(step, missed).length > 0, step.prompt);
      assert.equal(stepFocus(step, NEW_STEP).length > 0, !step.searchFirst && step.focus.length > 0);
      assert.deepEqual(stepFocus(step, { ...NEW_STEP, found: step.targets }), step.doneFocus ?? []);
    }
  });

  test('The basics: touching cells, then the rest of the row and column, then the last porcupine', () => {
    const [first, touching, lines, last] = stepsOf('basics');
    const puzzle = puzzleOf(first);
    assert.deepEqual(groupCells(puzzle, first.focus[0]), first.targets, 'a pen with a single cell');
    const [p] = first.targets;
    const all = Array.from({ length: puzzle.cellCount }, (_, c) => c).filter((c) => c !== p);
    const near = all.filter(
      (c) => Math.abs(puzzle.rowOf[c] - puzzle.rowOf[p]) <= 1 && Math.abs(puzzle.colOf[c] - puzzle.colOf[p]) <= 1,
    );
    assert.ok(first.hideMarks, 'no × before the player learns to make them');
    assert.deepEqual(touching.targets, near);
    assert.deepEqual(lines.marks, near);
    const inLine = all.filter((c) => puzzle.rowOf[c] === puzzle.rowOf[p] || puzzle.colOf[c] === puzzle.colOf[p]);
    assert.deepEqual(lines.targets, inLine.filter((c) => !near.includes(c)));
    assert.deepEqual(sorted([...last.porcupines, ...last.targets]), sorted(solve(puzzle, 1).firstSolution!));
    assert.deepEqual(open(puzzle, last.porcupines, last.focus[0]), last.targets);
  });

  test('Plus One: a full row, two last spots, and a pen that needs room for two', () => {
    const [full, spots, room] = stepsOf('twins');
    const puzzle = puzzleOf(full);
    assert.equal(puzzle.quota, 2);
    assert.deepEqual(sorted([...full.porcupines, ...full.targets]), groupCells(puzzle, full.focus[0]));
    assert.deepEqual(open(puzzle, spots.porcupines, spots.focus[0]), spots.targets);

    const other = puzzleOf(room);
    const inside = groupCells(other, room.focus[0]);
    const outside = Array.from({ length: other.cellCount }, (_, c) => c).filter((c) => !inside.includes(c));
    const left = (c: number) => open(other, [c], room.focus[0]);
    assert.deepEqual(outside.filter((c) => left(c).length < 2), room.targets);
    // No other cell is an answer for a subtler reason: two that don't touch always remain.
    for (const c of outside.filter((x) => !room.targets.includes(x))) {
      assert.ok(left(c).some((a) => open(other, [c, a], room.focus[0]).length > 0), `cell ${c}`);
    }
  });

  test('Underpass: the other part of a full pen, a last spot at one end, and a cell that blocks both ends', () => {
    const [other, spot, room] = stepsOf('burrows');
    const puzzle = puzzleOf(other);
    const [large, small] = penParts(puzzle.regionOf, puzzle.size, other.focus[0].index);
    assert.ok(small.includes(other.porcupines[0]));
    assert.deepEqual(other.targets, sorted(large));

    assert.deepEqual(open(puzzle, spot.porcupines, spot.focus[0]), spot.targets);
    assert.ok(small.includes(spot.targets[0]));

    const last = puzzleOf(room);
    const inside = groupCells(last, room.focus[0]);
    assert.equal(penParts(last.regionOf, last.size, room.focus[0].index).length, 2);
    const blocking = Array.from({ length: last.cellCount }, (_, c) => c).filter(
      (c) => !inside.includes(c) && open(last, [c], room.focus[0]).length === 0,
    );
    assert.deepEqual(blocking, room.targets);
  });

  test('dragging crosses out answers and never counts as a mistake', () => {
    const [place, cross] = stepsOf('basics');
    const state = dragStep(cross, NEW_STEP, [10, 11, 12]);
    assert.deepEqual(state.found, [11, 12]);
    assert.equal(state.misses, 0);
    assert.equal(dragStep(cross, state, [10, 11]), state);
    assert.equal(dragStep(place, NEW_STEP, place.targets), NEW_STEP);
  });

  test('hints link to the lesson about their technique', () => {
    const pens = (n: number) => Array.from({ length: n }, (_, index) => ({ kind: 'pen' as const, index }));
    const fence = (n: number) => lessonForHint({ kind: 'pigeonhole', inner: pens(n), outer: pens(n), targets: [1] });
    assert.equal(fence(2), 'fence');
    assert.equal(fence(3), 'big-fence');
    assert.equal(lessonForHint({ kind: 'reveal', cell: 1 }), null);
    for (const lesson of ['last-spot', 'no-room', 'fence', 'big-fence', 'follow-through']) assert.ok(lessonById(lesson));
  });
});
