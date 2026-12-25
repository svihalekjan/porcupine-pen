import { levelCount } from './levelRegistry';
import { DIFFICULTIES, MODE_LIST, MODES, packLevelId, type Mode } from './packs';
import type { Difficulty } from './types';

export interface Challenge {
  readonly mode: Mode;
  readonly size: number;
  readonly difficulty: Difficulty;
}

/**
 * One step up from a puzzle: the next difficulty on the same board size, or
 * after Hard the next bigger board (still Hard), and after the biggest one the
 * smallest board of the next mode. From a size that is no longer offered,
 * straight to the next bigger one. Null after the last mode.
 */
export function nextChallenge({ mode, size, difficulty }: Challenge): Challenge | null {
  const harder = DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) + 1];
  if (harder && MODES[mode].packSizes.includes(size)) return { mode, size, difficulty: harder };
  const bigger = MODES[mode].packSizes.find((s) => s > size);
  if (bigger !== undefined) return { mode, size: bigger, difficulty };
  const nextMode = MODE_LIST.at(MODE_LIST.indexOf(mode) + 1);
  return nextMode ? { mode: nextMode, size: MODES[nextMode].packSizes[0], difficulty } : null;
}

/** Number of the first bundled level of a list that isn't solved yet; null if all are. */
export function firstUnsolvedNumber(
  { mode, size, difficulty }: Challenge,
  completed: Readonly<Record<string, unknown>>,
): number | null {
  const count = levelCount(mode, size, difficulty);
  for (let n = 1; n <= count; n++) {
    if (!completed[packLevelId(mode, size, difficulty, n)]) return n;
  }
  return null;
}

/** The first bundled level of a list that isn't solved yet (level 1 if all are). */
export function firstUnsolvedLevelId(list: Challenge, completed: Readonly<Record<string, unknown>>): string {
  return packLevelId(list.mode, list.size, list.difficulty, firstUnsolvedNumber(list, completed) ?? 1);
}
