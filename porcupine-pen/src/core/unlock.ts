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
  const prefix = `${listId(mode, size, difficulty)}-`;
  let solved = 0;
  for (const id of Object.keys(completed)) {
    if (id.startsWith(prefix) && levelInfo(id)?.kind === 'pack') solved++;
  }
  return { unlocked: solved >= needed, solved: Math.min(solved, needed), needed };
}

/** The endless slot of a mode that is open or closest to opening (the easiest, smallest one on a tie). */
export function closestEndless(completed: Completed, mode: Mode) {
  const slots = MODES[mode].endlessSizes.flatMap((size) =>
    DIFFICULTIES.map((difficulty) => ({ size, difficulty, ...endlessUnlock(completed, mode, size, difficulty) })),
  );
  return slots.reduce((best, slot) => (slot.solved > best.solved ? slot : best));
}
