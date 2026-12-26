import { useRouter, type Href } from 'expo-router';
import { useMemo } from 'react';

import { endlessKey, endlessLevelId } from '@/core/levelRegistry';
import { firstUnsolvedLevelId, type Challenge } from '@/core/challenge';
import type { TrickId } from '@/core/academy';
import { MODES, packId, type Mode } from '@/core/packs';
import type { Difficulty } from '@/core/types';
import { endlessUnlock } from '@/core/unlock';
import { useProgress } from '@/store/ProgressContext';

function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

interface NavOptions {
  readonly replace?: boolean;
}

/** Opening levels and packs from anywhere, including endless "continue or start new". */
export function useLevelNavigation() {
  const router = useRouter();
  const { progress, startEndless } = useProgress();

  return useMemo(() => {
    const go = (href: Href, replace = false) => {
      if (replace) router.replace(href);
      else router.push(href);
    };
    const newEndless = (mode: Mode, size: number, difficulty: Difficulty, { replace }: NavOptions = {}) => {
      const id = endlessLevelId(mode, size, difficulty, randomSeed());
      startEndless(endlessKey(mode, size, difficulty), id);
      go(`/play/${id}`, replace);
    };
    const openEndless = (mode: Mode, size: number, difficulty: Difficulty, { replace }: NavOptions = {}) => {
      const current = progress.endless[endlessKey(mode, size, difficulty)]?.currentId;
      if (current) go(`/play/${current}`, replace);
      else newEndless(mode, size, difficulty, { replace });
    };
    return {
      openLevel: (id: string, { replace }: NavOptions = {}) => go(`/play/${id}`, replace),
      openPack: (mode: Mode, size: number) => go(`/levels/${packId(mode, size)}`),
      openCalendar: () => go('/calendar'),
      openStats: () => go('/stats'),
      openAchievements: () => go('/achievements'),
      openAcademy: () => go('/academy'),
      /** Opens a lesson on top of a puzzle; finishing it leads back there. */
      openLessonFromHint: (id: string) => go(`/academy/${id}?from=hint`),
      openLesson: (id: string, { replace }: NavOptions = {}) => go(`/academy/${id}`, replace),
      /** Opens a round of practice; from a hint it leads back to the puzzle. */
      openPractice: (trick: TrickId, { fromHint = false } = {}) => go(`/practice/${trick}${fromHint ? '?from=hint' : ''}`),
      /** Continues the unfinished endless puzzle for this slot, or starts a new one. */
      openEndless,
      /**
       * Opens a harder puzzle in place of the current one: endless players stay in
       * Endless while that slot is unlocked, everyone else gets the next unsolved level.
       */
      openChallenge: (challenge: Challenge, preferEndless: boolean) => {
        const { mode, size, difficulty } = challenge;
        const endless =
          preferEndless &&
          MODES[mode].endlessSizes.includes(size) &&
          endlessUnlock(progress.completed, mode, size, difficulty).unlocked;
        if (endless) {
          openEndless(mode, size, difficulty, { replace: true });
        } else {
          go(`/play/${firstUnsolvedLevelId(challenge, progress.completed)}`, true);
        }
      },
      /** Always starts a fresh endless puzzle (e.g. "New puzzle" after a win). */
      newEndless,
      /** Straight to the home screen, also when the level was opened from a level list. */
      home: () => router.dismissTo('/'),
      back: () => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      },
    };
  }, [router, progress.endless, progress.completed, startEndless]);
}
