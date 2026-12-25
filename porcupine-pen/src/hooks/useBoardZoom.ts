import { useCallback, useRef, useState } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { NO_ZOOM, SNAP_ZOOM, type Zoom } from '@/core/zoom';

const RESET_MS = 220;

/**
 * The zoom of one board. It moves outside React's rendering, so pinching stays smooth.
 * While `locked`, fingers don't change it.
 */
export function useBoardZoom(locked: boolean) {
  const live = useRef<Zoom>(NO_ZOOM);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);

  const current = useCallback(() => live.current, []);

  const move = useCallback(
    (zoom: Zoom) => {
      live.current = zoom;
      scale.set(zoom.scale);
      x.set(zoom.x);
      y.set(zoom.y);
      setZoomed(zoom.scale > 1);
    },
    [scale, x, y],
  );

  /** Back to the whole board. */
  const reset = useCallback(() => {
    if (live.current.scale === 1) return;
    live.current = NO_ZOOM;
    const timing = { duration: RESET_MS };
    scale.set(withTiming(1, timing));
    x.set(withTiming(0, timing));
    y.set(withTiming(0, timing));
    setZoomed(false);
  }, [scale, x, y]);

  /** The fingers were lifted. */
  const settle = useCallback(() => {
    if (live.current.scale < SNAP_ZOOM) reset();
  }, [reset]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return { locked, zoomed, style, current, move, reset, settle };
}

export type BoardZoom = ReturnType<typeof useBoardZoom>;
