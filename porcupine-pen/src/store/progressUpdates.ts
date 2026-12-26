import { LESSONS, LESSONS_TO_GRADUATE, type TrickId } from '@/core/academy';
import { endlessKey, levelInfo } from '@/core/levelRegistry';
import { withHintCounted, withRoundPractised } from '@/core/practice';
import { hasMoves } from '@/core/puzzle';
import { addRecent } from '@/core/resume';
import { isLateDaily } from '@/core/streak';
import type { EndlessRecord, LevelRecord, Progress, SavedGame } from '@/services/storage';

/**
 * How the saved progress changes, as pure functions: each takes the progress
 * and returns the new one (or the same object if nothing changed). The
 * `ProgressContext` applies and stores them.
 */

const NEW_ENDLESS: EndlessRecord = { currentId: null, solved: 0, bestMs: null };

/** Keeps the board of a level that is being played. */
export function withGame(progress: Progress, levelId: string, game: SavedGame): Progress {
  const info = levelInfo(levelId);
  if (info?.kind === 'endless') {
    // Endless keeps one board per slot: not a finished one, nor one that was replaced.
    const slot = progress.endless[endlessKey(info.mode, info.size, info.difficulty)];
    if (slot?.currentId !== levelId) return progress;
  }
  const played = hasMoves(game.board);
  // Only looking at a puzzle leaves nothing to keep.
  if (!played && !game.hintsUsed && !progress.games[levelId]) return progress;
  return {
    ...progress,
    games: { ...progress.games, [levelId]: game },
    recent: played ? addRecent(progress.recent, levelId) : progress.recent,
  };
}

export interface Win {
  readonly levelId: string;
  readonly timeMs: number;
  readonly hintsUsed: number;
  readonly at: Date;
}

/** Records a solve: totals and best time for endless, the level's record for all others. */
export function withWin(progress: Progress, win: Win): Progress {
  const recent = addRecent(progress.recent, win.levelId);
  return levelInfo(win.levelId)?.kind === 'endless'
    ? { ...withEndlessWin(progress, win), recent }
    : { ...progress, recent, completed: { ...progress.completed, [win.levelId]: levelRecord(progress, win) } };
}

function withEndlessWin(progress: Progress, { levelId, timeMs }: Win): Progress {
  const info = levelInfo(levelId);
  if (!info) return progress;
  const key = endlessKey(info.mode, info.size, info.difficulty);
  const record = progress.endless[key] ?? NEW_ENDLESS;
  // Playing the same puzzle again can improve the time, but it's still one puzzle.
  const first = record.currentId === levelId;
  // A finished board is not kept; the next tap starts a fresh puzzle.
  const { [levelId]: _finished, ...games } = progress.games;
  return {
    ...progress,
    games,
    endless: {
      ...progress.endless,
      [key]: {
        currentId: first ? null : record.currentId,
        solved: record.solved + (first ? 1 : 0),
        bestMs: record.bestMs === null ? timeMs : Math.min(record.bestMs, timeMs),
      },
    },
  };
}

function levelRecord(progress: Progress, { levelId, timeMs, hintsUsed, at }: Win): LevelRecord {
  const previous = progress.completed[levelId];
  const best = previous && previous.bestMs <= timeMs ? previous : { bestMs: timeMs, hintsUsed };
  const noHints = hintsUsed === 0 || previous?.noHints || previous?.hintsUsed === 0;
  // The first solve decides: replaying an on-time daily later doesn't make it late.
  const late = previous ? previous.late : isLateDaily(levelId, at);
  return {
    ...best,
    completedAt: at.getTime(),
    ...(noHints && { noHints: true as const }),
    ...(late && { late: true as const }),
  };
}

/** Makes `levelId` the current endless puzzle of its slot, dropping the unfinished board before it. */
export function withEndlessStarted(progress: Progress, slot: string, levelId: string): Progress {
  const record = progress.endless[slot] ?? NEW_ENDLESS;
  const games = { ...progress.games };
  if (record.currentId && record.currentId !== levelId) delete games[record.currentId];
  return { ...progress, games, endless: { ...progress.endless, [slot]: { ...record, currentId: levelId } } };
}

export function withLessonDone(progress: Progress, lessonId: string): Progress {
  if (progress.lessonsDone.includes(lessonId)) return progress;
  return { ...progress, lessonsDone: [...progress.lessonsDone, lessonId] };
}

/** Clears the ticks of all lessons; the achievement for them stays. */
export function withLessonsRestarted(progress: Progress): Progress {
  return {
    ...progress,
    lessonsDone: [],
    graduated:
      progress.graduated ||
      LESSONS.filter((lesson) => progress.lessonsDone.includes(lesson.id)).length >= LESSONS_TO_GRADUATE,
  };
}

/** Remembers that a hint explained `trick`, so practice can be offered. */
export function withTrickHint(progress: Progress, trick: TrickId): Progress {
  return { ...progress, tricks: withHintCounted(progress.tricks, trick) };
}

/** Records a round of practice in which `clean` positions were solved without help. */
export function withPractice(progress: Progress, trick: TrickId, clean: number): Progress {
  return { ...progress, tricks: withRoundPractised(progress.tricks, trick, clean) };
}
