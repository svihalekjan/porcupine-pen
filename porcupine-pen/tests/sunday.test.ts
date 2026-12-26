/** The Sunday Underpass and the daily reminder. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { afterWin } from '@/core/afterWin';
import { penParts } from '@/core/burrows';
import { gradePuzzle } from '@/core/grader';
import {
  dailyDateOf,
  dailyIdForDay,
  dayNumber,
  FIRST_SUNDAY,
  isSunday,
  levelInfo,
  resolveLevel,
  sundayDateOf,
  sundayIdForDay,
} from '@/core/levelRegistry';
import { createPuzzle } from '@/core/puzzle';
import { isReminderTime, plannedReminders, REMINDER_DAYS, shouldOfferReminder, stepReminder } from '@/core/reminder';
import { dailyShareText } from '@/core/share';
import { solve } from '@/core/solver';
import { computeStreak, isLateDaily } from '@/core/streak';

const keyOf = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
/** Pens of the first Sunday, row by row. */
const FIRST_LAYOUT = '011222344011125344011115555016155555006655555000665555333768558777788558788888555';
const win = { bestMs: 65_000, completedAt: 1, hintsUsed: 0 };

describe('Sunday Underpass', () => {
  test('there is one every Sunday from the first on, and none on other days', () => {
    assert.ok(isSunday(FIRST_SUNDAY));
    assert.equal(new Date(`${FIRST_SUNDAY}T12:00:00Z`).getUTCDay(), 0);
    for (let i = 0; i < 14; i++) {
      const key = keyOf(dayNumber(FIRST_SUNDAY) + i);
      assert.equal(sundayIdForDay(key), i % 7 === 0 ? `sunday-${key}` : null);
    }
    assert.equal(sundayIdForDay('2026-12-20'), null, 'before the first');
    assert.equal(levelInfo('sunday-2026-12-28'), null, 'a Monday');
    assert.equal(sundayDateOf('sunday-2027-01-03'), '2027-01-03');
  });

  test('every bundled one has a single solution, an underpass and the right difficulty', () => {
    const layouts = new Set<string>();
    for (let i = 0; i < 78; i++) {
      const level = resolveLevel(sundayIdForDay(keyOf(dayNumber(FIRST_SUNDAY) + i * 7))!)!;
      const puzzle = createPuzzle(level);
      layouts.add(level.regions.join());
      assert.equal(solve(puzzle, 2).count, 1, level.id);
      assert.equal(gradePuzzle(puzzle), level.difficulty, level.id);
      assert.ok(puzzle.regionOf.some((pen) => penParts(puzzle.regionOf, puzzle.size, pen).length === 2), level.id);
    }
    assert.equal(layouts.size, 78);
    // After the last one they start over.
    const again = resolveLevel(sundayIdForDay(keyOf(dayNumber(FIRST_SUNDAY) + 78 * 7))!)!;
    assert.deepEqual(again.regions, resolveLevel(`sunday-${FIRST_SUNDAY}`)!.regions);
  });

  test('published Sundays never change', () => {
    assert.equal(resolveLevel(`sunday-${FIRST_SUNDAY}`)!.regions.join(''), FIRST_LAYOUT);
  });

  test('it is no daily: the streak ignores it, and it is never late', () => {
    const id = `sunday-${FIRST_SUNDAY}`;
    assert.equal(dailyDateOf(id), null);
    assert.equal(isLateDaily(id, new Date(2027, 5, 1)), false);
    assert.equal(computeStreak([id], new Date(2026, 11, 27)).current, 0);
  });

  test('after the dailies the win card leads to it, and the other way round', () => {
    const today = new Date(2026, 11, 27);
    const [classic, twins] = [dailyIdForDay('classic', FIRST_SUNDAY), dailyIdForDay('twins', FIRST_SUNDAY)];
    const sunday = `sunday-${FIRST_SUNDAY}`;
    const after = (id: string, solved: string[]) =>
      afterWin(id, levelInfo(id)!, { completed: Object.fromEntries(solved.map((s) => [s, win])), endless: {} }, today);
    const nextId = (result: ReturnType<typeof after>) => (result.next?.kind === 'level' ? result.next.id : null);
    assert.equal(nextId(after(classic, [classic])), twins);
    assert.equal(nextId(after(twins, [classic, twins])), sunday);
    assert.equal(nextId(after(sunday, [sunday])), classic);
    assert.equal(after(sunday, [classic, twins, sunday]).next, null);
  });

  test('sharing includes it, and leaves the times out in Relaxed', () => {
    const completed = { [`daily-${FIRST_SUNDAY}`]: win, [`sunday-${FIRST_SUNDAY}`]: win };
    assert.match(dailyShareText(FIRST_SUNDAY, completed, 0)!, /\nSunday Underpass 9×9 · 1:05 · no hints$/);
    assert.match(dailyShareText(FIRST_SUNDAY, completed, 0, true)!, /\nClassic 7×7 · no hints\nSunday Underpass 9×9 · no hints$/);
  });
});

describe('daily reminder', () => {
  const at = (hour: number) => new Date(2026, 11, 26, hour);

  test('one a day at the chosen time, starting today only if there is something left to do', () => {
    const plan = plannedReminders(at(12), 19 * 60 + 30, false);
    assert.equal(plan.length, REMINDER_DAYS);
    assert.deepEqual(plan[0].at, new Date(2026, 11, 26, 19, 30));
    assert.deepEqual(plan[1].at, new Date(2026, 11, 27, 19, 30));
    assert.match(plan[1].body, /Sunday/);
    const tomorrow = new Date(2026, 11, 27, 19, 30);
    assert.deepEqual(plannedReminders(at(12), 19 * 60 + 30, true)[0].at, tomorrow, 'solved already');
    assert.deepEqual(plannedReminders(at(20), 19 * 60 + 30, false)[0].at, tomorrow, 'too late today');
    assert.deepEqual(plannedReminders(at(12), null, false), []);
  });

  test('the time moves in half hours around the clock', () => {
    assert.equal(stepReminder(0, -1), 23 * 60 + 30);
    assert.equal(stepReminder(23 * 60 + 30, 1), 0);
    for (const bad of [-1, 1440, 1.5, '19:00', null]) assert.equal(isReminderTime(bad), false);
  });

  test('offered once, after the second daily', () => {
    assert.equal(shouldOfferReminder(1, null, false), false);
    assert.equal(shouldOfferReminder(2, null, false), true);
    assert.equal(shouldOfferReminder(9, null, true), false);
    assert.equal(shouldOfferReminder(9, 600, false), false);
  });
});
