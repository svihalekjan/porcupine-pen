import { firstUnsolvedNumber } from './challenge';
import { levelCount, levelInfo } from './levelRegistry';
import { DIFFICULTIES, listId, MODES, packLevelId, type Mode } from './packs';
import type { Difficulty } from './types';

/**
 * What is open to play. Derived from the solved levels, never stored:
 * - levels of a list open one after the other (solved ones stay open);
 * - Endless opens per mode, size and difficulty, after enough levels of that list.
 */
export const LEVELS_TO_UNLOCK_ENDLESS = 100;

type Completed = Readonly<Record<string, unknown>>;

// Saved progress is never changed in place, so the counts belong to that one object.
const countsOf = new WeakMap<Completed, ReadonlyMap<string, number>>();

/** How many bundled levels of a list are solved. All lists are counted at once and remembered. */
export function solvedCount(completed: Completed, mode: Mode, size: number, difficulty: Difficulty): number {
  let counts = countsOf.get(completed);
  if (!counts) {
    const fresh = new Map<string, number>();
    for (const id of Object.keys(completed)) {
      const info = levelInfo(id);
      if (info?.kind !== 'pack') continue;
      const list = listId(info.mode, info.size, info.difficulty);
      fresh.set(list, (fresh.get(list) ?? 0) + 1);
    }
    counts = fresh;
    countsOf.set(completed, counts);
  }
  return counts.get(listId(mode, size, difficulty)) ?? 0;
}

export function isLevelUnlocked(
  completed: Completed,
  mode: Mode,
  size: number,
  difficulty: Difficulty,
  n: number,
): boolean {
  if (completed[packLevelId(mode, size, difficulty, n)]) return true;
  return n === firstUnsolvedNumber({ mode, size, difficulty }, completed);
}

export interface EndlessUnlock {
  readonly unlocked: boolean;
  /** Levels solved towards unlocking, at most `needed`. */
  readonly solved: number;
  readonly needed: number;
}

export function endlessUnlock(completed: Completed, mode: Mode, size: number, difficulty: Difficulty): EndlessUnlock {
  const needed = Math.min(LEVELS_TO_UNLOCK_ENDLESS, levelCount(mode, size, difficulty));
  const solved = solvedCount(completed, mode, size, difficulty);
  return { unlocked: solved >= needed, solved: Math.min(solved, needed), needed };
}

/** The endless slot of a mode that is open or closest to opening (the easiest, smallest one on a tie). */
export function closestEndless(completed: Completed, mode: Mode) {
  const slots = MODES[mode].endlessSizes.flatMap((size) =>
    DIFFICULTIES.map((difficulty) => ({ size, difficulty, ...endlessUnlock(completed, mode, size, difficulty) })),
  );
  return slots.reduce((best, slot) => (slot.solved > best.solved ? slot : best));
}
