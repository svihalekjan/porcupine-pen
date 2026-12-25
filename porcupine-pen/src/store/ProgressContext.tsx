import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { LESSONS } from '@/core/academy';
import { endlessKey, levelInfo } from '@/core/levelRegistry';
import { isLateDaily } from '@/core/streak';
import { addRecent } from '@/core/resume';
import { newRewards, type Reward } from '@/core/rewards';
import type { LevelDefinition } from '@/core/types';
import { progressRepository } from '@/services/deviceStorage';
import {
  EMPTY_PROGRESS,
  type Progress,
  type SavedGame,
  type Settings,
} from '@/services/storage';

const SAVE_DELAY_MS = 400;

interface News {
  readonly from: string;
  readonly rewards: readonly Reward[];
}

export interface ProgressApi {
  /** False until saved progress has been read from storage. */
  readonly ready: boolean;
  readonly progress: Progress;
  saveGame(levelId: string, game: SavedGame): void;
  /** What the last win or lesson unlocked, and which level or lesson that was. */
  readonly news: News | null;
  /** Records a solve: best time for starter/daily, stats for endless. */
  recordWin(level: LevelDefinition, timeMs: number, hintsUsed: number): void;
  /**
   * Makes `levelId` the current endless puzzle for its slot (mode, size and
   * difficulty; see `endlessKey`), dropping the previous unfinished board.
   */
  startEndless(slot: string, levelId: string): void;
  /** Ticks off an Academy lesson. */
  finishLesson(lessonId: string): void;
  /** Clears the ticks of all lessons; the achievement for them stays. */
  restartLessons(): void;
  updateSettings(patch: Partial<Settings>): void;
  /** Writes immediately (used when the app goes to the background). */
  flush(): void;
}

const ProgressContext = createContext<ProgressApi | null>(null);

/**
 * Owns all saved progress: it loads once, holds it in memory, and writes it
 * back (debounced). Screens read and update it through `useProgress()`.
 */
export function ProgressProvider({ children }: { readonly children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  // Mirrors `progress` synchronously, so `flush` never writes stale data.
  const latest = useRef<Progress>(EMPTY_PROGRESS);

  const [news, setNews] = useState<News | null>(null);

  const update = useCallback((change: (prev: Progress) => Progress) => {
    latest.current = change(latest.current);
    setProgress(latest.current);
  }, []);

  /** An update that may earn rewards; `from` is the level or lesson behind it. */
  const achieve = useCallback(
    (from: string, change: (prev: Progress) => Progress) => {
      const before = latest.current;
      update(change);
      setNews({ from, rewards: newRewards(before, latest.current, new Date()) });
    },
    [update],
  );

  useEffect(() => {
    let cancelled = false;
    progressRepository.load().then((loaded) => {
      if (cancelled) return;
      latest.current = loaded;
      setProgress(loaded);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const flush = useCallback(() => {
    void progressRepository.save(latest.current);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(flush, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, progress, flush]);

  useEffect(() => {
    if (!ready) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') flush();
    });
    return () => subscription.remove();
  }, [ready, flush]);

  const api = useMemo<ProgressApi>(
    () => ({
      ready,
      progress,
      news,
      flush,
      saveGame: (levelId, game) =>
        update((prev) => ({
          ...prev,
          games: { ...prev.games, [levelId]: game },
          // Only looking at a puzzle doesn't make it the one to continue.
          recent: game.board.every((cell) => cell === 'empty') ? prev.recent : addRecent(prev.recent, levelId),
        })),
      recordWin: (level, timeMs, hintsUsed) =>
        achieve(level.id, (prev) => {
          const info = levelInfo(level.id);
          if (info?.kind === 'endless') {
            const key = endlessKey(info.mode, info.size, info.endlessDifficulty ?? 'medium');
            const record = prev.endless[key] ?? { currentId: null, solved: 0, bestMs: null };
            // A finished endless board is not kept; the next tap starts a fresh puzzle.
            const { [level.id]: _finished, ...games } = prev.games;
            return {
              ...prev,
              recent: addRecent(prev.recent, level.id),
              games,
              endless: {
                ...prev.endless,
                [key]: {
                  currentId: record.currentId === level.id ? null : record.currentId,
                  solved: record.solved + 1,
                  bestMs: record.bestMs === null ? timeMs : Math.min(record.bestMs, timeMs),
                },
              },
            };
          }
          const previous = prev.completed[level.id];
          const best = previous && previous.bestMs <= timeMs ? previous : { bestMs: timeMs, hintsUsed };
          const noHints = hintsUsed === 0 || previous?.noHints || previous?.hintsUsed === 0;
          // The first solve decides: replaying an on-time daily later doesn't make it late.
          const late = previous ? previous.late : isLateDaily(level.id, new Date()) || undefined;
          return {
            ...prev,
            recent: addRecent(prev.recent, level.id),
            completed: {
              ...prev.completed,
              [level.id]: { ...best, completedAt: Date.now(), ...(noHints && { noHints: true as const }), ...(late && { late }) },
            },
          };
        }),
      startEndless: (slot, levelId) =>
        update((prev) => {
          const key = slot;
          const record = prev.endless[key] ?? { currentId: null, solved: 0, bestMs: null };
          const games = { ...prev.games };
          if (record.currentId && record.currentId !== levelId) delete games[record.currentId];
          return { ...prev, games, endless: { ...prev.endless, [key]: { ...record, currentId: levelId } } };
        }),
      restartLessons: () =>
        update((prev) => ({
          ...prev,
          lessonsDone: [],
          graduated: prev.graduated || LESSONS.every((lesson) => prev.lessonsDone.includes(lesson.id)),
        })),
      finishLesson: (lessonId) =>
        achieve(lessonId, (prev) =>
          prev.lessonsDone.includes(lessonId) ? prev : { ...prev, lessonsDone: [...prev.lessonsDone, lessonId] },
        ),
      updateSettings: (patch) =>
        update((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } })),
    }),
    [ready, progress, news, flush, update, achieve],
  );

  return <ProgressContext value={api}>{children}</ProgressContext>;
}

export function useProgress(): ProgressApi {
  const api = use(ProgressContext);
  if (!api) throw new Error('useProgress must be used inside <ProgressProvider>');
  return api;
}
