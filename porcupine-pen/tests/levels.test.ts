/**
 * Level data and generation: the shipped packs, ids, and determinism.
 *
 * The reference layouts below pin the generator. If one of these tests fails
 * after a generator change, saved endless boards would no longer match their
 * layout. Only update the references if that is intended. Dailies are bundled;
 * their references must never change.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { generateBurrowLevel } from '@/core/burrowGenerator';
import { canonicalKey, codecOf, decodeRegions, encodedLength, encodeRegions } from '@/core/codec';
import { generateLevel } from '@/core/generator';
import { gradePuzzle } from '@/core/grader';
import { DAILY_DIFFICULTY, dailyIdForDay, dailyLevelId, dateKey, isInstant, levelCount, levelInfo, migrateLevelId, resolveLevel } from '@/core/levelRegistry';
import { LEGACY_PACK_DATA } from '@/core/legacyPackData';
import { DAILY_MODES, DIFFICULTIES, LEVELS_PER_LIST, MODE_LIST, MODES, packLevelId } from '@/core/packs';
import { POOL } from '@/core/pool';
import { DAILY_BLOCKS } from '@/core/pool/dailies';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import type { Quota } from '@/core/types';
import { isSolved } from '@/core/validator';

import { boardWith, pensAreConnected, samePartition } from './helpers';

describe('bundled level pool', () => {
  for (const mode of MODE_LIST) {
    for (const size of [...MODES[mode].retiredSizes, ...MODES[mode].packSizes]) {
      for (const difficulty of DIFFICULTIES) {
        test(`${mode} ${size}×${size} ${difficulty}: all levels decode; sample is valid`, () => {
          const list = POOL[`${mode}-${size}`]?.[difficulty];
          assert.ok(list, 'list exists');
          const count = levelCount(mode, size, difficulty);
          assert.ok(Number.isInteger(count) && count >= 10 && count <= LEVELS_PER_LIST, `${count} levels`);
          assert.equal(list.length, count * codecOf(mode).length(size));
          assert.equal(resolveLevel(packLevelId(mode, size, difficulty, count + 1)), null, 'no level past the end');
          for (let n = 1; n <= count; n++) {
            const level = resolveLevel(packLevelId(mode, size, difficulty, n));
            assert.ok(level, `level ${n} resolves`);
            assert.equal(new Set(level.regions).size, size, `level ${n} has ${size} pens`);
            // Full checks on a sample here; `npm run validate-pool` checks all of them.
            if (n > 10 && n % 97 !== 0) continue;
            const puzzle = createPuzzle(level);
            const { count, firstSolution } = solve(puzzle, 2);
            assert.equal(count, 1, `level ${n} has exactly one solution`);
            assert.ok(isSolved(puzzle, boardWith(size * size, firstSolution!)), `level ${n} solution passes rules`);
            assert.equal(gradePuzzle(puzzle), difficulty, `level ${n} is ${difficulty}`);
          }
        });
      }
    }
  }
});

describe('codec', () => {
  test('round trip keeps the pens; canonical key ignores rotation', () => {
    const level = generateLevel({ size: 9, seed: 5 })!;
    const back = decodeRegions(encodeRegions(level.regions, 9), 9)!;
    assert.ok(samePartition(level.regions, back));
    const rotated = level.regions.map((_, i) => level.regions[(i % 9) * 9 + (8 - Math.floor(i / 9))]);
    assert.equal(canonicalKey(rotated, 9), canonicalKey(level.regions, 9));
    assert.equal(decodeRegions('???', 9), null);
  });

  test('Underpass: also keeps which parts belong together', () => {
    const { encode, decode, length } = codecOf('burrows');
    for (const size of [6, 8, 10]) {
      const { regions } = generateBurrowLevel({ size, seed: 3 })!;
      const text = encode(regions, size);
      assert.equal(text.length, length(size));
      assert.deepEqual(decode(text, size), regions, 'pens are numbered in reading order');
      const rotated = regions.map((_, i) => regions[(i % size) * size + (size - 1 - Math.floor(i / size))]);
      assert.equal(canonicalKey(rotated, size, encode), canonicalKey(regions, size, encode));
      assert.equal(decode(text.slice(1), size), null);
    }
  });
});

describe('level ids', () => {
  test('old ids migrate to the same puzzles', () => {
    assert.equal(migrateLevelId('starter-5'), 'classic-5-easy-1');
    assert.equal(migrateLevelId('classic-6-12'), 'classic-6-medium-2');
    assert.equal(migrateLevelId('twins-10-30'), 'twins-10-hard-10');
    assert.equal(migrateLevelId('daily-2026-12-22'), 'daily-2026-12-22');
    assert.equal(migrateLevelId('classic-6-easy-12'), 'classic-6-easy-12');
    // Every earlier 30-level pack level is still the same puzzle under its new id.
    for (const [pack, levels] of Object.entries(LEGACY_PACK_DATA)) {
      if (pack.startsWith('burrows')) continue; // had its own ids, see burrows.test.ts
      levels.forEach(([digits], i) => {
        const level = resolveLevel(`${pack}-${i + 1}`);
        assert.ok(level && samePartition(level.regions, [...digits].map(Number)), `${pack}-${i + 1}`);
      });
    }
  });

  test('daily ids and configs', () => {
    assert.equal(dailyLevelId('classic', new Date(2026, 0, 5)), 'daily-2026-01-05');
    assert.equal(dailyLevelId('twins', new Date(2026, 11, 22)), 'daily-twins-2026-12-22');
    const twinsDaily = resolveLevel('daily-twins-2026-12-22')!;
    assert.equal(twinsDaily.quota, 2);
    assert.equal(twinsDaily.size, 8);
    assert.equal(resolveLevel('daily-twins-2026-12-24')!.size, 8, 'days before the switch keep their puzzle');
    assert.equal(resolveLevel('daily-twins-2026-12-25')!.size, 9);
    assert.equal(levelInfo('daily-twins-2026-12-25')!.size, 9);
    assert.equal(resolveLevel('daily-2026-12-22')!.size, 7);
  });

  test('endless 10×10 is pack-only; legacy endless ids still work', () => {
    assert.equal(resolveLevel('endless-classic-10-hard-1'), null);
    assert.equal(levelInfo('endless-6-123')?.kind, 'endless');
  });

  test('invalid ids are rejected', () => {
    for (const bad of ['', 'x', 'classic-11-easy-1', 'classic-5-easy-1001', 'classic-5-easy-0', 'twins-7-hard-1', 'classic-5-31', 'daily-2026-1-1', '../x']) {
      assert.equal(resolveLevel(bad), null, bad);
    }
  });

  test('packs and dailies are instant; uncached generated levels are not', () => {
    assert.equal(isInstant('classic-5-easy-1000'), true);
    assert.equal(isInstant('daily-twins-2031-01-01'), true);
    assert.equal(isInstant('endless-classic-7-easy-99'), false);
  });
});

describe('daily puzzles', () => {
  /** The date key `days` after `key`. */
  const plusDays = (key: string, days: number) => {
    const [y, m, d] = key.split('-').map(Number);
    return dateKey(new Date(y, m - 1, d + days));
  };

  for (const mode of DAILY_MODES) {
    test(`${mode}: every bundled day is a valid ${DAILY_DIFFICULTY} puzzle`, () => {
      for (const { from, size, levels } of DAILY_BLOCKS[mode]) {
        const count = levels.length / encodedLength(size);
        assert.ok(Number.isInteger(count));
        for (let i = 0; i < count; i++) {
          const id = dailyIdForDay(mode, plusDays(from, i));
          const level = resolveLevel(id);
          assert.ok(level && level.size === size, id);
          assert.equal(new Set(level.regions).size, size, id);
          const puzzle = createPuzzle(level);
          assert.equal(solve(puzzle, 2).count, 1, `${id} has exactly one solution`);
          assert.equal(gradePuzzle(puzzle), DAILY_DIFFICULTY, id);
        }
      }
    });
  }

  test('after the last bundled day they repeat, skipping the old 8×8 Plus One', () => {
    const regionsOn = (id: string) => resolveLevel(id)!.regions;
    assert.deepEqual(regionsOn('daily-2028-06-22'), regionsOn('daily-2026-12-22'));
    assert.deepEqual(regionsOn('daily-2028-06-23'), regionsOn('daily-2026-12-23'));
    assert.deepEqual(regionsOn('daily-twins-2028-06-22'), regionsOn('daily-twins-2026-12-25'));
    assert.notDeepEqual(regionsOn('daily-2028-06-21'), regionsOn('daily-2028-06-22'));
    assert.equal(resolveLevel('daily-twins-2035-03-01')!.size, 9);
  });

  // Published puzzles, as phones generated them before they were bundled (pens may be numbered differently).
  const published: [id: string, regions: string][] = [
    ['daily-2026-12-22', '0111111023331122331112553341555364655536465553666'],
    ['daily-twins-2026-12-22', '2000001120003031200333312244433124444441555555417556666677777777'],
  ];
  for (const [id, regions] of published) {
    test(`${id} never changes`, () => {
      assert.ok(samePartition(resolveLevel(id)!.regions, [...regions].map(Number)));
    });
  }
});

describe('determinism (reference layouts)', () => {
  const references: [id: string, regions: string, difficulty: string | null][] = [
    ['endless-6-123456789', '111200112223111233444443444443544443', null],
    ['endless-classic-7-hard-42', '0002111002222133322663432266544466655666665666666', 'hard'],
    ['endless-burrows-7-medium-7', '0001122300142233014423351332335533333656363666666', 'medium'],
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
    test(`${quota === 1 ? 'Classic' : 'Plus One'} ${size}×${size}: unique, connected, graded as asked`, () => {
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
