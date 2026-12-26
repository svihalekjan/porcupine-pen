import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Mood } from './CharacterArt';
import { CharacterIcon } from './CharacterIcon';

interface MascotProps {
  readonly size: number;
  readonly mood?: Mood;
  /** How many times it jumps when it appears. It then sits still, to save battery. */
  readonly hops?: number;
  readonly delayMs?: number;
}

/** The first of the squad outside the board (home screen, win card). */
export function Mascot({ size, mood = 'calm', hops = 0, delayMs = 0 }: MascotProps) {
  const lift = useSharedValue(0);

  useEffect(() => {
    if (hops === 0) return;
    // With the system's Reduce Motion on, Reanimated skips straight to the end (0).
    lift.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) }),
            withTiming(0, { duration: 90 }),
          ),
          hops,
        ),
      ),
    );
    return () => {
      cancelAnimation(lift);
      lift.set(0);
    };
  }, [hops, delayMs, lift]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: -size * 0.16 * lift.get() }, { rotate: `${-7 * lift.get()}deg` }],
  }));
  return (
    <Animated.View style={animated}>
      <CharacterIcon size={size} mood={mood} />
    </Animated.View>
  );
}
