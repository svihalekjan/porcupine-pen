/**
 * Rules, solver, Auto-X and hints, for both Classic (quota 1) and Twins (quota 2).
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { excludedCells } from '@/core/assist';
import { applyExplanation, explainNextStep, focusGroups, groupCells, targetCells } from '@/core/explain';
import { resolveLevel } from '@/core/levelRegistry';
import { LEVELS } from './starterLevels';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { isSolved, validate } from '@/core/validator';

import { boardWith } from './helpers';

const classic = createPuzzle(LEVELS[1]); // 6×6
const classicSolution = solve(classic, 1).firstSolution!;
const twins = createPuzzle(resolveLevel('twins-8-easy-1')!);
const twinsSolution = solve(twins, 1).firstSolution!;

describe('validator', () => {
  test('the solution is solved, an empty board is not', () => {
    assert.equal(isSolved(classic, boardWith(36, classicSolution)), true);
    assert.equal(isSolved(classic, boardWith(36, [])), false);
  });

  test('marks do not affect solving', () => {
    const board = boardWith(36, classicSolution).map((s) => (s === 'empty' ? 'marked' : s));
    assert.equal(isSolved(classic, board), true);
  });

  test('two in a row and touching porcupines are conflicts (Classic)', () => {
    const rules = validate(classic, boardWith(36, [0, 1])).map((v) => v.rule);
    assert.ok(rules.includes('row'));
    assert.ok(rules.includes('adjacency'));
  });

  test('Twins: two in a row is fine, three is a conflict', () => {
    assert.deepEqual(validate(twins, boardWith(64, twinsSolution.slice(0, 2))), []);
    assert.ok(validate(twins, boardWith(64, [0, 2, 4])).some((v) => v.rule === 'row'));
  });
});

describe('solver', () => {
  test('Classic solution has one porcupine per row', () => {
    assert.equal(classicSolution.length, 6);
    assert.equal(new Set(classicSolution.map((c) => Math.floor(c / 6))).size, 6);
  });

  test('Twins solution has two per row', () => {
    assert.equal(twinsSolution.length, 16);
  });

  test('stops at the limit', () => {
    const open = createPuzzle({ id: 't', name: 't', size: 5, regions: Array(25).fill(0).map((_, i) => i % 5) });
    assert.ok(solve(open, 2).count <= 2);
  });
});

describe('Auto-X', () => {
  test('Classic: a porcupine rules out its row, column, pen and neighbours', () => {
    const p = classicSolution[0];
    const excluded = excludedCells(classic, boardWith(36, [p]));
    for (let c = 0; c < 6; c++) {
      const cell = Math.floor(p / 6) * 6 + c;
      if (cell !== p) assert.ok(excluded.has(cell), `row cell ${cell}`);
    }
    assert.ok(!excluded.has(p));
    assert.ok(!excluded.has(classicSolution[1]));
  });

  test('Twins: one porcupine does not rule out its row; a full row does', () => {
    const [a, b] = twinsSolution;
    assert.ok(!excludedCells(twins, boardWith(64, [a])).has(b));
    const full = excludedCells(twins, boardWith(64, [a, b]));
    const row = Math.floor(a / 8);
    for (let c = 0; c < 8; c++) {
      const cell = row * 8 + c;
      if (cell !== a && cell !== b) assert.ok(full.has(cell));
    }
  });
});

describe('explained hints', () => {
  test('a misplaced porcupine is pointed out first, then a wrong ×', () => {
    const wrong = [...Array(36).keys()].find((i) => !classicSolution.includes(i))!;
    assert.deepEqual(explainNextStep(classic, boardWith(36, [wrong])), { kind: 'wrongPorcupine', cell: wrong });
    const board = boardWith(36, []).map((s, i) => (i === classicSolution[2] ? 'marked' : s));
    assert.deepEqual(explainNextStep(classic, board), { kind: 'wrongMark', cell: classicSolution[2] });
  });

  test('nothing to explain once solved', () => {
    assert.equal(explainNextStep(classic, boardWith(36, classicSolution)).kind, 'none');
  });

  test('a forced step highlights its group and outlines the forced cells', () => {
    const level = resolveLevel('classic-5-easy-1')!;
    const puzzle = createPuzzle(level);
    const step = explainNextStep(puzzle, boardWith(25, []));
    assert.equal(step.kind, 'forced');
    assert.ok(focusGroups(step).flatMap((group) => groupCells(puzzle, group)).length >= targetCells(step).length);
  });

  // Follow hints from an empty board to the end. Every step must be correct
  // (never cross out a solution cell, never place a wrong porcupine), and fair
  // puzzles should always have a logical step (no "reveal" fallback).
  const levels = [
    'classic-5-easy-1', 'classic-6-medium-11', 'classic-7-hard-42', 'classic-10-hard-500',
    'twins-8-easy-3', 'twins-9-medium-77', 'twins-10-hard-900', 'twins-10-easy-900', 'twins-11-easy-500', 'twins-11-hard-900', 'twins-12-medium-200', 'twins-12-hard-200',
  ];
  for (const id of levels) {
    test(`following hints solves ${id} with logic only`, () => {
      const level = resolveLevel(id)!;
      const puzzle = createPuzzle(level);
      const solution = new Set(solve(puzzle, 1).firstSolution!);
      let board = boardWith(level.size * level.size, []);
      const used = new Set<string>();
      for (let step = 0; step < 400 && !isSolved(puzzle, board); step++) {
        const e = explainNextStep(puzzle, board);
        assert.notEqual(e.kind, 'none');
        assert.notEqual(e.kind, 'reveal', `${id}: no logical step at step ${step}`);
        assert.ok(e.kind !== 'wrongPorcupine' && e.kind !== 'wrongMark', `${id}: hints led to a mistake`);
        used.add(e.kind);
        board = applyExplanation(board, e);
        board.forEach((state, cell) => {
          if (state === 'marked') assert.ok(!solution.has(cell), `${id}: crossed out a solution cell`);
          if (state === 'porcupine') assert.ok(solution.has(cell), `${id}: placed a wrong porcupine`);
        });
      }
      assert.ok(isSolved(puzzle, board), `${id} solved`);
    });
  }
});
