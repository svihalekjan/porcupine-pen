import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import type { TrickId } from '@/core/academy';
import { newRewards, type Reward } from '@/core/rewards';
import { progressRepository } from '@/services/deviceStorage';
import { EMPTY_PROGRESS, type Progress, type SavedGame, type Settings } from '@/services/storage';

import {
  withEndlessStarted,
  withGame,
  withLessonDone,
  withLessonsRestarted,
  withPractice,
  withTrickHint,
  withWin,
} from './progressUpdates';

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
  /** Records a solve: best time for bundled levels and dailies, stats for endless. */
  recordWin(levelId: string, timeMs: number, hintsUsed: number): void;
  /**
   * Makes `levelId` the current endless puzzle for its slot (mode, size and
   * difficulty; see `endlessKey`), dropping the previous unfinished board.
   */
  startEndless(slot: string, levelId: string): void;
  /** Ticks off an Academy lesson. */
  finishLesson(lessonId: string): void;
  /** Clears the ticks of all lessons; the achievement for them stays. */
  restartLessons(): void;
  /** A hint explained this trick. */
  countTrick(trick: TrickId): void;
  /** Records a finished round of practice; `clean` counts the positions solved without help. */
  finishPractice(trick: TrickId, clean: number): void;
  /** The player answered the offer of a daily reminder on Home. */
  dismissReminder(): void;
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

  const flush = useCallback(() => {
    void progressRepository.save(latest.current);
  }, []);

  /** An update that may earn rewards, saved at once; `from` is the level or lesson behind it. */
  const achieve = useCallback(
    (from: string, change: (prev: Progress) => Progress) => {
      const before = latest.current;
      update(change);
      flush();
      setNews({ from, rewards: newRewards(before, latest.current, new Date()) });
    },
    [update, flush],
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
      saveGame: (levelId, game) => update((prev) => withGame(prev, levelId, game)),
      recordWin: (levelId, timeMs, hintsUsed) =>
        achieve(levelId, (prev) => withWin(prev, { levelId, timeMs, hintsUsed, at: new Date() })),
      startEndless: (slot, levelId) => update((prev) => withEndlessStarted(prev, slot, levelId)),
      restartLessons: () => update(withLessonsRestarted),
      finishLesson: (lessonId) => achieve(lessonId, (prev) => withLessonDone(prev, lessonId)),
      countTrick: (trick) => update((prev) => withTrickHint(prev, trick)),
      finishPractice: (trick, clean) => {
        update((prev) => withPractice(prev, trick, clean));
        flush();
      },
      dismissReminder: () => update((prev) => ({ ...prev, reminderOffered: true })),
      updateSettings: (patch) =>
        update((prev) => ({
          ...prev,
          settings: { ...prev.settings, ...patch },
          // Whoever finds the reminder in the settings doesn't need the offer.
          reminderOffered: prev.reminderOffered || patch.reminder !== undefined,
        })),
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
