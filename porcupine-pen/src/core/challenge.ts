import { levelCount } from './levelRegistry';
import { DIFFICULTIES, MODES, packLevelId, type Mode } from './packs';
import type { Difficulty } from './types';

export interface Challenge {
  readonly mode: Mode;
  readonly size: number;
  readonly difficulty: Difficulty;
}

/**
 * One step up from a puzzle: the next difficulty on the same board size, or
 * after Hard the next bigger board (still Hard). Null when nothing is harder.
 */
export function nextChallenge({ mode, size, difficulty }: Challenge): Challenge | null {
  const harder = DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) + 1];
  if (harder) return { mode, size, difficulty: harder };
  const bigger = MODES[mode].packSizes.find((s) => s > size);
  return bigger === undefined ? null : { mode, size: bigger, difficulty };
}

/** The first bundled level of a list that isn't solved yet (level 1 if all are). */
export function firstUnsolvedLevelId(
  { mode, size, difficulty }: Challenge,
  completed: Readonly<Record<string, unknown>>,
): string {
  const count = levelCount(mode, size, difficulty);
  for (let n = 1; n <= count; n++) {
    const id = packLevelId(mode, size, difficulty, n);
    if (!completed[id]) return id;
  }
  return packLevelId(mode, size, difficulty, 1);
}
