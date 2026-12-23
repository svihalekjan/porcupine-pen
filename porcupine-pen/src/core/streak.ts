import { dailyDateOf, dateKey, dayNumber } from './levelRegistry';

/** A streak freeze covers one missed day, at most once in this many days. */
export const FREEZE_EVERY_DAYS = 7;

/** Finishing this soon after midnight still counts for the day before. */
const GRACE_HOURS = 3;

/** True if solving daily `id` at `now` is too late to count for the streak. False for other levels. */
export function isLateDaily(id: string, now: Date): boolean {
  const key = dailyDateOf(id);
  if (!key) return false;
  const cutoff = new Date(now);
  cutoff.setHours(cutoff.getHours() - GRACE_HOURS);
  return key < dateKey(cutoff);
}

/** Ids of solved levels, without past dailies solved later from the calendar. */
export function onTimeIds(completed: Readonly<Record<string, { readonly late?: boolean }>>): string[] {
  return Object.keys(completed).filter((id) => !completed[id].late);
}

export interface Streak {
  /**
   * Days solved in the running streak, up to today (or up to yesterday, if today
   * isn't solved yet). Days covered by a freeze keep it alive but don't count.
   */
  readonly current: number;
  readonly best: number;
  readonly solvedToday: boolean;
  /** Missed days covered by a freeze (YYYY-MM-DD). */
  readonly frozen: ReadonlySet<string>;
  /** Days until a freeze is available again; 0 means one is ready now. */
  readonly freezeInDays: number;
}

/** YYYY-MM-DD of a `dayNumber`. */
function keyOfDay(day: number): string {
  return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Daily streak from the ids of levels solved on time (see `onTimeIds`). A day counts when at least one
 * daily challenge (Classic or Twins) was solved that day.
 *
 * One missed day is forgiven by a freeze, unless another day in the week before
 * was already forgiven. Freezes follow from the solved days alone, so there is
 * nothing to store. A new streak always starts with a freeze ready.
 *
 * Before you play today, the streak still shows the run that ended yesterday
 * (or the day before, if yesterday is frozen).
 */
export function computeStreak(solvedLevelIds: Iterable<string>, today: Date): Streak {
  const todayNumber = dayNumber(dateKey(today));
  const solved = new Set<number>();
  for (const id of solvedLevelIds) {
    const key = dailyDateOf(id);
    if (key && dayNumber(key) <= todayNumber) solved.add(dayNumber(key));
  }
  const days = [...solved].sort((a, b) => a - b);

  const frozen = new Set<string>();
  let lastFreeze: number | null = null;
  const canFreeze = (day: number) => lastFreeze === null || day - lastFreeze >= FREEZE_EVERY_DAYS;
  /** Whether the streak survives from `last` to `next`, using a freeze if needed. */
  const bridge = (last: number, next: number): boolean => {
    if (next - last <= 1) return true;
    const missed = next - 1;
    if (next - last > 2 || !canFreeze(missed)) return false;
    frozen.add(keyOfDay(missed));
    lastFreeze = missed;
    return true;
  };

  let current = 0;
  let best = 0;
  days.forEach((day, i) => {
    if (i > 0 && !bridge(days[i - 1], day)) {
      current = 0;
      lastFreeze = null;
    }
    current++;
    best = Math.max(best, current);
  });
  const last = days.at(-1);
  if (last !== undefined && !bridge(last, todayNumber)) {
    current = 0;
    lastFreeze = null;
  }

  return {
    current,
    best,
    solvedToday: solved.has(todayNumber),
    frozen,
    freezeInDays: lastFreeze === null ? 0 : Math.max(0, FREEZE_EVERY_DAYS - (todayNumber - lastFreeze)),
  };
}

export interface DayStatus {
  readonly key: string;
  /** One-letter weekday. */
  readonly letter: string;
  readonly status: 'solved' | 'frozen' | 'open';
  readonly isToday: boolean;
}

/** The last `count` days, oldest first and ending today, with how each one went. */
export function recentDays(
  solvedLevelIds: Iterable<string>,
  frozen: ReadonlySet<string>,
  today: Date,
  count: number,
): DayStatus[] {
  const solved = new Set([...solvedLevelIds].map(dailyDateOf));
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (count - 1 - i));
    const key = dateKey(date);
    return {
      key,
      letter: 'SMTWTFS'[date.getDay()],
      status: solved.has(key) ? 'solved' : frozen.has(key) ? 'frozen' : 'open',
      isToday: i === count - 1,
    };
  });
}
