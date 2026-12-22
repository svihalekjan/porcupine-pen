import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import { endlessKey, endlessLevelId } from '@/core/levelRegistry';
import { packId, type Mode } from '@/core/packs';
import type { Difficulty } from '@/core/types';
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
    const go = (href: `/play/${string}` | `/levels/${string}`, replace = false) => {
      if (replace) router.replace(href);
      else router.push(href);
    };
    const newEndless = (mode: Mode, size: number, difficulty: Difficulty, { replace }: NavOptions = {}) => {
      const id = endlessLevelId(mode, size, difficulty, randomSeed());
      startEndless(endlessKey(mode, size, difficulty), id);
      go(`/play/${id}`, replace);
    };
    return {
      openLevel: (id: string, { replace }: NavOptions = {}) => go(`/play/${id}`, replace),
      openPack: (mode: Mode, size: number) => go(`/levels/${packId(mode, size)}`),
      /** Continues the unfinished endless puzzle for this slot, or starts a new one. */
      openEndless: (mode: Mode, size: number, difficulty: Difficulty) => {
        const current = progress.endless[endlessKey(mode, size, difficulty)]?.currentId;
        if (current) go(`/play/${current}`);
        else newEndless(mode, size, difficulty);
      },
      /** Always starts a fresh endless puzzle (e.g. "New puzzle" after a win). */
      newEndless,
      back: () => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      },
    };
  }, [router, progress.endless, startEndless]);
}
