import { firstUnsolvedNumber } from './challenge';
import { dailyDateOf, dailyIdForDay, dateKey, endlessKey, formatDayLabel, levelCount, sundayDateOf, sundayIdForDay, type LevelInfo } from './levelRegistry';
import { DAILY_MODES, DIFFICULTY_LABEL, LEVELS_PER_LIST, MODES, packLevelId } from './packs';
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
    case 'daily':
    case 'sunday':
      return afterDaily(id, progress, today);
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

/** Offers the same day's other puzzles while one is still open: the dailies first, then Sunday's extra. */
function afterDaily(id: string, { completed }: AfterWinInput, today: Date): AfterWin {
  const day = dailyDateOf(id) ?? sundayDateOf(id) ?? dateKey(today);
  const open = DAILY_MODES.find((mode) => !completed[dailyIdForDay(mode, day)]);
  if (open) {
    return { next: { kind: 'level', label: `Play Daily ${MODES[open].label}`, id: dailyIdForDay(open, day) } };
  }
  const sunday = sundayIdForDay(day);
  if (sunday && !completed[sunday]) {
    return { next: { kind: 'level', label: 'Play Sunday Underpass', id: sunday } };
  }
  const all = sunday ? 'All three' : 'Both';
  return {
    next: null,
    note:
      day < dateKey(today)
        ? `${all} puzzles of ${formatDayLabel(day)} are done!`
        : `${sunday ? 'All three puzzles' : 'Both dailies'} done! Come back tomorrow for new ones.`,
  };
}
