/**
 * Rules, solver, Auto-X and hints, for both Classic (quota 1) and Twins (quota 2).
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { excludedCells, getHint } from '@/core/assist';
import { resolveLevel } from '@/core/levelRegistry';
import { LEVELS } from '@/core/levels';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { isSolved, validate } from '@/core/validator';

import { boardWith } from './helpers';

const classic = createPuzzle(LEVELS[1]); // 6×6
const classicSolution = solve(classic, 1).firstSolution!;
const twins = createPuzzle(resolveLevel('twins-8-1')!);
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

describe('hints', () => {
  test('flags a misplaced porcupine first', () => {
    const wrong = [...Array(36).keys()].find((i) => !classicSolution.includes(i))!;
    assert.deepEqual(getHint(classic, boardWith(36, [wrong])), { kind: 'wrongPorcupine', cell: wrong });
  });

  test('then a × on a solution cell', () => {
    const board = boardWith(36, []).map((s, i) => (i === classicSolution[2] ? 'marked' : s));
    assert.deepEqual(getHint(classic, board), { kind: 'wrongMark', cell: classicSolution[2] });
  });

  test('otherwise reveals a solution cell', () => {
    const hint = getHint(twins, boardWith(64, []));
    assert.equal(hint.kind, 'reveal');
    assert.ok(hint.kind === 'reveal' && twinsSolution.includes(hint.cell));
  });

  test('nothing to say once solved', () => {
    assert.equal(getHint(classic, boardWith(36, classicSolution)).kind, 'none');
  });
});
