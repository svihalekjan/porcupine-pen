import { endlessKey, levelInfo } from './levelRegistry';
import { DIFFICULTIES, MODES, type Mode } from './packs';
import type { Difficulty } from './types';

/** The parts of the saved progress that statistics are made from. */
export interface StatsInput {
  readonly completed: Readonly<Record<string, { readonly bestMs: number; readonly hintsUsed?: number }>>;
  readonly endless: Readonly<Record<string, { readonly solved: number; readonly bestMs: number | null }>>;
}

export interface Summary {
  readonly solved: number;
  /** Null when nothing is solved. */
  readonly bestMs: number | null;
  /** Average of each puzzle's best time. */
  readonly averageMs: number | null;
  readonly withoutHints: number;
}

export interface EndlessRow {
  readonly size: number;
  readonly difficulty: Difficulty;
  readonly solved: number;
  readonly bestMs: number | null;
}

export interface ModeStats {
  /** For Underpass, the Sunday puzzles. */
  readonly daily: Summary;
  readonly levels: readonly { readonly size: number; readonly total: Summary; readonly by: Readonly<Record<Difficulty, Summary>> }[];
  /** Only the endless puzzles that were played. Endless keeps no averages or hint counts. */
  readonly endless: readonly EndlessRow[];
}

export interface Stats {
  /** Everything solved, Endless included. */
  readonly solved: number;
  /** Levels and dailies whose best run needed no hints. */
  readonly withoutHints: number;
  /** Solved before hints were counted, so not in `withoutHints` either way. */
  readonly hintsUnknown: number;
  readonly byMode: Readonly<Record<Mode, ModeStats>>;
}

type Win = StatsInput['completed'][string];

function summarize(wins: readonly Win[]): Summary {
  const times = wins.map((win) => win.bestMs);
  return {
    solved: wins.length,
    bestMs: times.length > 0 ? times.reduce((a, b) => Math.min(a, b)) : null,
    averageMs: times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : null,
    withoutHints: wins.filter((win) => win.hintsUsed === 0).length,
  };
}

export function computeStats({ completed, endless }: StatsInput): Stats {
  // "classic-6-easy" or "classic-daily" → its wins.
  const groups = new Map<string, Win[]>();
  const wins: Win[] = [];
  for (const [id, win] of Object.entries(completed)) {
    const info = levelInfo(id);
    if (!info) continue;
    const key = info.kind === 'daily' || info.kind === 'sunday' ? `${info.mode}-daily` : `${info.mode}-${info.size}-${info.difficulty}`;
    const group = groups.get(key);
    if (group) group.push(win);
    else groups.set(key, [win]);
    wins.push(win);
  }

  // Sizes no longer offered only show up if something was solved on them.
  const isSolvedSize = (mode: Mode, size: number) =>
    DIFFICULTIES.some((d) => groups.has(`${mode}-${size}-${d}`) || (endless[endlessKey(mode, size, d)]?.solved ?? 0) > 0);
  const sizesOf = (mode: Mode, offered: readonly number[]) => [
    ...MODES[mode].retiredSizes.filter((size) => isSolvedSize(mode, size)),
    ...offered,
  ];

  const statsOf = (mode: Mode): ModeStats => ({
    daily: summarize(groups.get(`${mode}-daily`) ?? []),
    levels: sizesOf(mode, MODES[mode].packSizes).map((size) => {
      const of = (difficulty: Difficulty) => groups.get(`${mode}-${size}-${difficulty}`) ?? [];
      return {
        size,
        total: summarize(DIFFICULTIES.flatMap(of)),
        by: { easy: summarize(of('easy')), medium: summarize(of('medium')), hard: summarize(of('hard')) },
      };
    }),
    endless: sizesOf(mode, MODES[mode].endlessSizes).flatMap((size) =>
      DIFFICULTIES.flatMap((difficulty) => {
        const record = endless[endlessKey(mode, size, difficulty)];
        return record && record.solved > 0 ? [{ size, difficulty, solved: record.solved, bestMs: record.bestMs }] : [];
      }),
    ),
  });

  return {
    solved: wins.length + Object.values(endless).reduce((sum, record) => sum + record.solved, 0),
    withoutHints: wins.filter((win) => win.hintsUsed === 0).length,
    hintsUnknown: wins.filter((win) => win.hintsUsed === undefined).length,
    byMode: { classic: statsOf('classic'), twins: statsOf('twins'), burrows: statsOf('burrows') },
  };
}
