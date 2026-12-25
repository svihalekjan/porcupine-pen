import { firstUnsolvedNumber } from './challenge';
import { burrowLevelId, dailyDateOf, dailyIdForDay, dateKey, endlessKey, formatDayLabel, levelCount, type LevelInfo } from './levelRegistry';
import { DIFFICULTY_LABEL, LEVELS_PER_LIST, MODES, packLevelId } from './packs';
import { BURROW_LEVELS } from './pool/burrows';
import { endlessUnlock, isLevelUnlocked, LEVELS_TO_UNLOCK_ENDLESS } from './unlock';

/** The parts of the saved progress that decide what comes after a win. */
export interface AfterWinInput {
  readonly completed: Readonly<Record<string, unknown>>;
  readonly endless: Readonly<Record<string, { readonly solved: number }>>;
}

/** What the main button of the win card does. */
export type NextStep = { readonly label: string } & (
  | { readonly kind: 'level'; readonly id: string }
  | { readonly kind: 'newEndless' }
  | { readonly kind: 'back' }
);

export interface AfterWin {
  /** Null when there is nothing to go on with. */
  readonly next: NextStep | null;
  readonly note?: string;
}

/** What to offer after solving level `id`. The win is already part of the progress. */
export function afterWin(id: string, info: LevelInfo, progress: AfterWinInput, today: Date): AfterWin {
  switch (info.kind) {
    case 'endless':
      return afterEndless(info, progress);
    case 'pack':
      return afterLevel(info, progress);
    case 'burrows':
      return afterBurrows(info, progress);
    case 'daily':
      return afterDaily(id, info, progress, today);
  }
}

function afterEndless({ mode, size, difficulty }: LevelInfo, { endless }: AfterWinInput): AfterWin {
  const solved = endless[endlessKey(mode, size, difficulty)]?.solved ?? 0;
  const board = `${size}×${size}`;
  return {
    next: { kind: 'newEndless', label: `New ${board} puzzle` },
    note: `${solved} ${DIFFICULTY_LABEL[difficulty].toLowerCase()} ${board} ${solved === 1 ? 'puzzle' : 'puzzles'} solved`,
  };
}

function afterLevel({ mode, size, difficulty, number = 1 }: LevelInfo, { completed }: AfterWinInput): AfterWin {
  const count = levelCount(mode, size, difficulty);
  // Levels open in order; after replaying one past a gap, go to the gap.
  const next = isLevelUnlocked(completed, mode, size, difficulty, number + 1)
    ? number + 1
    : firstUnsolvedNumber({ mode, size, difficulty }, completed);
  if (next === null || number >= count) {
    const last = `That was the last ${DIFFICULTY_LABEL[difficulty].toLowerCase()} level`;
    return {
      next: { kind: 'back', label: 'Back to levels' },
      note: count < LEVELS_PER_LIST ? `${last} for now. More are coming in an update!` : `${last}. Impressive!`,
    };
  }
  const opensEndless =
    number === LEVELS_TO_UNLOCK_ENDLESS &&
    MODES[mode].endlessSizes.includes(size) &&
    endlessUnlock(completed, mode, size, difficulty).unlocked;
  return {
    next: { kind: 'level', label: `Next: level ${next}`, id: packLevelId(mode, size, difficulty, next) },
    note: opensEndless
      ? `Endless ${DIFFICULTY_LABEL[difficulty]} ${size}×${size} is now open on the home screen!`
      : undefined,
  };
}

function afterBurrows({ number = 1 }: LevelInfo, { completed }: AfterWinInput): AfterWin {
  const open = BURROW_LEVELS.map((_, i) => i + 1).filter((n) => n !== number && !completed[burrowLevelId(n)]);
  // The next open one after this, else the first one skipped.
  const next = open.find((n) => n > number) ?? open[0];
  if (next === undefined) {
    return {
      next: { kind: 'back', label: 'Back to Burrows' },
      note: 'That was the whole trial. Did you like the tunnels?',
    };
  }
  return { next: { kind: 'level', label: `Next: level ${next}`, id: burrowLevelId(next) } };
}

/** Offers the same day's other puzzle if it's still open. */
function afterDaily(id: string, { mode }: LevelInfo, { completed }: AfterWinInput, today: Date): AfterWin {
  const day = dailyDateOf(id) ?? dateKey(today);
  const other = mode === 'classic' ? 'twins' : 'classic';
  const otherId = dailyIdForDay(other, day);
  if (!completed[otherId]) {
    return { next: { kind: 'level', label: `Play Daily ${MODES[other].label}`, id: otherId } };
  }
  return {
    next: null,
    note:
      day < dateKey(today)
        ? `Both puzzles of ${formatDayLabel(day)} are done!`
        : 'Both dailies done! Come back tomorrow for new ones.',
  };
}
