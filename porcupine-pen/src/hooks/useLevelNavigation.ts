import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import { endlessLevelId, type EndlessSize } from '@/core/levelRegistry';
import { useProgress } from '@/store/ProgressContext';

function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff);
}

/** Opening levels from anywhere, including endless "continue or start new". */
export function useLevelNavigation() {
  const router = useRouter();
  const { progress, startEndless } = useProgress();

  return useMemo(() => {
    const go = (id: string, replace: boolean) => {
      const href = `/play/${id}` as const;
      if (replace) router.replace(href);
      else router.push(href);
    };
    return {
      openLevel: (id: string, { replace = false } = {}) => go(id, replace),
      /** Continues the unfinished endless puzzle for `size`, or starts a new one. */
      openEndless: (size: EndlessSize) => {
        const current = progress.endless[String(size)]?.currentId;
        if (current) {
          go(current, false);
          return;
        }
        const id = endlessLevelId(size, randomSeed());
        startEndless(size, id);
        go(id, false);
      },
      /** Always starts a fresh endless puzzle (e.g. "New puzzle" after a win). */
      newEndless: (size: EndlessSize, { replace = false } = {}) => {
        const id = endlessLevelId(size, randomSeed());
        startEndless(size, id);
        go(id, replace);
      },
      home: () => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      },
    };
  }, [router, progress.endless, startEndless]);
}
