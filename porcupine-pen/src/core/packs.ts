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

/** Levels per pack: ten easy, ten medium, ten hard, in that order. */
export const LEVELS_PER_PACK = 30;
const BAND = LEVELS_PER_PACK / DIFFICULTIES.length;

/** Intended difficulty band for level number `n` (1-based) in a pack. */
export function bandOf(n: number): Difficulty {
  return DIFFICULTIES[Math.min(DIFFICULTIES.length - 1, Math.floor((n - 1) / BAND))];
}

export function packId(mode: Mode, size: number): string {
  return `${mode}-${size}`;
}

export function packLevelId(mode: Mode, size: number, n: number): string {
  return `${mode}-${size}-${n}`;
}

export function packTitle(mode: Mode, size: number): string {
  return `${MODES[mode].label} ${size}×${size}`;
}
