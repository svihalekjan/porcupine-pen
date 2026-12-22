/**
 * Level data and generation: the shipped packs, ids, and determinism.
 *
 * The reference layouts below pin the generator. If one of these tests fails
 * after a generator change, every device would get a different daily puzzle
 * and saved endless boards would no longer match their layout. Only update
 * the references if that is intended.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { generateLevel } from '@/core/generator';
import { gradePuzzle } from '@/core/grader';
import { dailyLevelId, isInstant, levelInfo, migrateLevelId, resolveLevel } from '@/core/levelRegistry';
import { PACK_DATA } from '@/core/packData';
import { bandOf, LEVELS_PER_PACK, MODE_LIST, MODES, packLevelId } from '@/core/packs';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import type { Quota } from '@/core/types';
import { isSolved } from '@/core/validator';

import { boardWith, pensAreConnected } from './helpers';

describe('shipped level packs', () => {
  for (const mode of MODE_LIST) {
    for (const size of MODES[mode].packSizes) {
      test(`${mode} ${size}×${size}: 30 valid levels in difficulty order`, () => {
        assert.equal(PACK_DATA[`${mode}-${size}`]?.length, LEVELS_PER_PACK);
        for (let n = 1; n <= LEVELS_PER_PACK; n++) {
          const id = packLevelId(mode, size, n);
          const level = resolveLevel(id);
          assert.ok(level, `${id} resolves`);
          const puzzle = createPuzzle(level);
          assert.equal(new Set(level.regions).size, size, `${id} has ${size} pens`);
          assert.ok(pensAreConnected(level.regions, size), `${id} pens connected`);
          const { count, firstSolution } = solve(puzzle, 2);
          assert.equal(count, 1, `${id} has exactly one solution`);
          assert.ok(isSolved(puzzle, boardWith(size * size, firstSolution!)), `${id} solution passes rules`);
          assert.equal(gradePuzzle(puzzle), level.difficulty, `${id} label matches grade`);
          assert.equal(level.difficulty, bandOf(n), `${id} is in the right difficulty band`);
        }
      });
    }
  }
});

describe('level ids', () => {
  test('starter levels became level 1 of the Classic packs', () => {
    assert.equal(migrateLevelId('starter-5'), 'classic-5-1');
    assert.equal(resolveLevel('starter-6')?.id, 'classic-6-1');
    assert.equal(migrateLevelId('daily-2026-12-22'), 'daily-2026-12-22');
  });

  test('daily ids and configs', () => {
    assert.equal(dailyLevelId('classic', new Date(2026, 0, 5)), 'daily-2026-01-05');
    assert.equal(dailyLevelId('twins', new Date(2026, 11, 22)), 'daily-twins-2026-12-22');
    const twinsDaily = resolveLevel('daily-twins-2026-12-22')!;
    assert.equal(twinsDaily.quota, 2);
    assert.equal(twinsDaily.size, 8);
    assert.equal(resolveLevel('daily-2026-12-22')!.size, 7);
  });

  test('endless 10×10 is pack-only; legacy endless ids still work', () => {
    assert.equal(resolveLevel('endless-classic-10-hard-1'), null);
    assert.equal(levelInfo('endless-6-123')?.kind, 'endless');
  });

  test('invalid ids are rejected', () => {
    for (const bad of ['', 'x', 'classic-11-1', 'classic-5-31', 'classic-5-0', 'twins-7-1', 'daily-2026-1-1', '../x']) {
      assert.equal(resolveLevel(bad), null, bad);
    }
  });

  test('packs are instant; uncached generated levels are not', () => {
    assert.equal(isInstant('twins-10-30'), true);
    assert.equal(isInstant('daily-twins-2031-01-01'), false);
  });
});

describe('determinism (reference layouts)', () => {
  const references: [id: string, regions: string, difficulty: string | null][] = [
    ['daily-2026-12-22', '0111111023331122331112553341555364655536465553666', 'medium'],
    ['daily-twins-2026-12-22', '2000001120003031200333312244433124444441555555417556666677777777', 'medium'],
    ['endless-6-123456789', '111200112223111233444443444443544443', null],
    ['endless-classic-7-hard-42', '0002111002222133322663432266544466655666665666666', 'hard'],
    ['endless-twins-8-easy-7', '0011123300011233000112330441123344461553444655536666677766677777', 'easy'],
  ];
  for (const [id, regions, difficulty] of references) {
    test(id, () => {
      const level = resolveLevel(id)!;
      assert.equal(level.regions.join(''), regions);
      assert.equal(level.difficulty ?? null, difficulty);
    });
  }
});

describe('generator', () => {
  const configs: [Quota, number][] = [[1, 5], [1, 7], [1, 9], [2, 8], [2, 9]];
  for (const [quota, size] of configs) {
    test(`${quota === 1 ? 'Classic' : 'Twins'} ${size}×${size}: unique, connected, graded as asked`, () => {
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        const level = generateLevel({ size, quota, difficulty, seed: size * 1000 + quota })!;
        assert.ok(level);
        const puzzle = createPuzzle(level);
        assert.equal(solve(puzzle, 2).count, 1);
        assert.ok(pensAreConnected(level.regions, size));
        assert.equal(gradePuzzle(puzzle), level.difficulty);
      }
    });
  }
});
