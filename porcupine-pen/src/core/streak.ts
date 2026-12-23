import { dailyDateOf, dateKey } from './levelRegistry';

export interface Streak {
  /** Consecutive days up to today (or up to yesterday, if today isn't solved yet). */
  readonly current: number;
  readonly best: number;
  readonly solvedToday: boolean;
}

/** The calendar day before `key` (YYYY-MM-DD), using local dates. */
function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d - 1));
}

/**
 * Daily streak from the ids of solved levels. A day counts when at least one
 * daily challenge (Classic or Twins) was solved that day.
 *
 * The current streak stays alive until a whole day is missed, so before you
 * play today it still shows the run that ended yesterday.
 */
export function computeStreak(solvedLevelIds: Iterable<string>, today: Date): Streak {
  const days = new Set<string>();
  for (const id of solvedLevelIds) {
    const day = dailyDateOf(id);
    if (day) days.add(day);
  }

  const todayKey = dateKey(today);
  const solvedToday = days.has(todayKey);
  let current = 0;
  let cursor = solvedToday ? todayKey : previousDay(todayKey);
  while (days.has(cursor)) {
    current++;
    cursor = previousDay(cursor);
  }

  let best = 0;
  for (const day of days) {
    if (days.has(previousDay(day))) continue; // not the start of a run
    let length = 0;
    let cursorDay = day;
    while (days.has(cursorDay)) {
      length++;
      const [y, m, d] = cursorDay.split('-').map(Number);
      cursorDay = dateKey(new Date(y, m - 1, d + 1));
    }
    best = Math.max(best, length);
  }

  return { current, best, solvedToday };
}

export interface DayStatus {
  readonly key: string;
  /** One-letter weekday. */
  readonly letter: string;
  readonly solved: boolean;
  readonly isToday: boolean;
}

/** The last `count` days, oldest first and ending today, with whether a daily was solved. */
export function recentDays(solvedLevelIds: Iterable<string>, today: Date, count: number): DayStatus[] {
  const solved = new Set([...solvedLevelIds].map(dailyDateOf));
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (count - 1 - i));
    const key = dateKey(date);
    return { key, letter: 'SMTWTFS'[date.getDay()], solved: solved.has(key), isToday: i === count - 1 };
  });
}
