import { use, useEffect } from 'react';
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

import { MOVE_MS } from '@/constants/winTiming';
import type { CharacterId } from '@/core/characters';

import type { Mood } from './CharacterArt';
import { CharacterIcon, SquadContext } from './CharacterIcon';
import { celebrationPose, poseStyle } from './moves';

interface MascotProps {
  readonly size: number;
  readonly mood?: Mood;
  /** The first of the squad if left out. */
  readonly character?: CharacterId;
  /** How many times it does its celebration move when it appears. It then sits still, to save battery. */
  readonly hops?: number;
  readonly delayMs?: number;
}

/** A character outside the board (home screen, win card). */
export function Mascot({ size, mood = 'calm', character, hops = 0, delayMs = 0 }: MascotProps) {
  const [lead] = use(SquadContext);
  const who = character ?? lead;
  const move = useSharedValue(0);

  useEffect(() => {
    if (hops === 0) return;
    // With the system's Reduce Motion on, Reanimated skips straight to the end, the normal pose.
    move.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(0, { duration: 0 }),
            withTiming(1, { duration: MOVE_MS, easing: Easing.linear }),
            withTiming(1, { duration: 160 }),
          ),
          hops,
        ),
      ),
    );
    return () => {
      cancelAnimation(move);
      move.set(0);
    };
  }, [hops, delayMs, move]);

  const animated = useAnimatedStyle(() => poseStyle(celebrationPose(who, move.get()), size));
  return (
    <Animated.View style={animated}>
      <CharacterIcon size={size} mood={mood} character={who} />
    </Animated.View>
  );
}
