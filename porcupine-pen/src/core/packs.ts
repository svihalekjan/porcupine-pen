import type { Difficulty, Quota } from './types';

/**
 * Classic: one porcupine per row, column and pen. Plus One: two (porcupine + porcupette).
 * Underpass: one, but some pens have two parts joined by an underpass.
 */
export type Mode = 'classic' | 'twins' | 'burrows';
/** The modes with a daily puzzle. */
export type DailyMode = Exclude<Mode, 'burrows'>;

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
  /**
   * Sizes no longer offered. Their ids still resolve, so solved levels keep
   * counting and lessons can use these boards.
   */
  readonly retiredSizes: readonly number[];
}

export const MODES: Readonly<Record<Mode, ModeInfo>> = {
  classic: {
    quota: 1,
    label: 'Classic',
    rule: 'One loner in every row, column and turf. They can’t touch, not even diagonally.',
    packSizes: [5, 6, 7, 8, 9, 10],
    endlessSizes: [5, 6, 7, 8, 9],
    retiredSizes: [],
  },
  twins: {
    quota: 2,
    label: 'Plus One',
    rule: 'Two loners in every row, column and turf. None may touch, not even diagonally.',
    // 8×8 has only two legal placements (mirror images), so every puzzle had the
    // same answer. 9×9 has 664 and 10×10 146,510. 13×13 takes about half a minute per level to generate.
    packSizes: [9, 10, 11, 12],
    endlessSizes: [9],
    retiredSizes: [8],
  },
  burrows: {
    quota: 1,
    label: 'Underpass',
    rule: 'One loner in every row, column and turf, and none may touch. Two parts joined by an underpass are one turf.',
    // On 5×5 there is no space for two parts that are clearly apart.
    packSizes: [6, 7, 8, 9, 10],
    endlessSizes: [6, 7, 8, 9],
    retiredSizes: [],
  },
};

/** Also the order in which "Challenge me" goes through the modes. */
export const MODE_LIST: readonly Mode[] = ['classic', 'twins', 'burrows'];
export const DAILY_MODES: readonly DailyMode[] = ['classic', 'twins'];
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
