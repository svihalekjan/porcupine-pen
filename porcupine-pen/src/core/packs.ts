import type { Difficulty, Quota } from './types';

/** Classic: one porcupine per row, column and pen. Twins: two (porcupine + porcupette). */
export type Mode = 'classic' | 'twins';

export interface ModeInfo {
  readonly quota: Quota;
  readonly label: string;
  readonly rule: string;
  /** Board sizes offered as level packs. */
  readonly packSizes: readonly number[];
  /**
   * Board sizes offered in Endless, where puzzles are generated on the phone.
   * The largest boards take seconds to generate, so they are pack-only.
   */
  readonly endlessSizes: readonly number[];
}

export const MODES: Readonly<Record<Mode, ModeInfo>> = {
  classic: {
    quota: 1,
    label: 'Classic',
    rule: 'One porcupine in every row, column and pen. They can’t touch, not even diagonally.',
    packSizes: [5, 6, 7, 8, 9, 10],
    endlessSizes: [5, 6, 7, 8, 9],
  },
  twins: {
    quota: 2,
    label: 'Twins',
    rule: 'A porcupine and its porcupette in every row, column and pen: two each. None may touch, not even diagonally.',
    packSizes: [8, 9, 10],
    endlessSizes: [8, 9],
  },
};

export const MODE_LIST: readonly Mode[] = ['classic', 'twins'];
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];
export const DIFFICULTY_LABEL: Readonly<Record<Difficulty, string>> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

/**
 * Bundled levels per mode, board size and difficulty, once a list is full (see
 * src/core/pool/). Some lists ship shorter and grow in later updates; use
 * `levelCount` in levelRegistry.ts for the actual number.
 */
export const LEVELS_PER_LIST = 1000;

/** A board size's levels screen: "<mode>-<size>", e.g. "classic-6". */
export function packId(mode: Mode, size: number): string {
  return `${mode}-${size}`;
}

/** A level list: one mode, board size and difficulty. */
export function listId(mode: Mode, size: number, difficulty: Difficulty): string {
  return `${mode}-${size}-${difficulty}`;
}

/** Id of level `n` (1-based) of a list, e.g. "classic-6-easy-12". */
export function packLevelId(mode: Mode, size: number, difficulty: Difficulty, n: number): string {
  return `${listId(mode, size, difficulty)}-${n}`;
}

export function packTitle(mode: Mode, size: number): string {
  return `${MODES[mode].label} ${size}×${size}`;
}
