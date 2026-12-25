import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { CelebrationId } from '@/core/rewards';
import { useTheme, type Theme } from '@/constants/theme';

import { DiscoBallPicture, DiscoParty } from './DiscoParty';

/** Celebrations made of many small pieces. */
type PartyId = Exclude<CelebrationId, 'hop' | 'disco'>;

const DURATION_MS = 5500;
const PIECES: Readonly<Record<PartyId, number>> = { leaves: 26, confetti: 44, fireflies: 24 };
/** Share of the time by which the last piece has started; each one then takes the rest. */
const LAST_START: Readonly<Record<PartyId, number>> = { leaves: 0.4, confetti: 0.12, fireflies: 0.3 };
/** About the middle of the board, as a share of the screen height. */
const BOARD = 0.42;

/** Looks random but is the same on every render: a value from 0 to 1 for piece `i`. */
const scatter = (i: number, salt: number) => ((i + 1) * 0.618034 + salt * 0.754878 + i * i * salt * 0.0137) % 1;

function pieceStyle(kind: PartyId, i: number, party: Theme['party'], scale = 1): ViewStyle {
  const size = (12 + 8 * scatter(i, 5)) * scale;
  switch (kind) {
    case 'leaves':
      // Two round corners and two pointed ones make a leaf.
      return {
        width: size * 1.3,
        height: size * 1.3,
        borderTopLeftRadius: size,
        borderBottomRightRadius: size,
        borderTopRightRadius: 2,
        borderBottomLeftRadius: 2,
        backgroundColor: party.leaves[i % party.leaves.length],
      };
    case 'confetti':
      return {
        width: size * 0.6,
        height: size,
        borderRadius: i % 3 === 0 ? size : 2,
        backgroundColor: party.confetti[i % party.confetti.length],
      };
    case 'fireflies':
      return {
        width: size * 1.7,
        height: size * 1.7,
        borderRadius: size,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: party.glow,
      };
  }
}

/** The bright middle of a firefly; its piece is the glow around it. */
function Core({ kind }: { readonly kind: PartyId }) {
  const { party } = useTheme();
  return kind === 'fireflies' ? <View style={[styles.core, { backgroundColor: party.firefly }]} /> : null;
}

/**
 * The clock of a celebration, from 0 to 1: runs once when `playing` turns on, and again when another
 * celebration is picked meanwhile. Every `Celebration` with the same clock shows the same moment.
 */
export function useCelebrationClock(id: CelebrationId, playing: boolean): SharedValue<number> {
  const clock = useSharedValue(0);
  useEffect(() => {
    if (!playing || id === 'hop') return;
    clock.set(withTiming(1, { duration: DURATION_MS, easing: Easing.linear }));
    return () => {
      cancelAnimation(clock);
      clock.set(0);
    };
  }, [clock, id, playing]);
  return clock;
}

interface CelebrationProps {
  readonly id: CelebrationId;
  readonly clock: SharedValue<number>;
}

/**
 * Lies over the whole screen; invisible before and after it plays, and never shown with the system's Reduce Motion on.
 * A dialog is a window of its own, so the game draws this twice, on the screen and in the win card. As both
 * follow one clock, the pieces seem to move on from the board to the card.
 */
export function Celebration({ id, clock }: CelebrationProps) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  if (id === 'hop' || reduceMotion) return null;
  return (
    <View style={styles.layer} aria-hidden>
      {id === 'disco' ? (
        <DiscoParty clock={clock} width={width} height={height} />
      ) : (
        Array.from({ length: PIECES[id] }, (_, i) => (
          <Piece key={`${id}${i}`} kind={id} index={i} clock={clock} width={width} height={height} />
        ))
      )}
    </View>
  );
}

interface PieceProps {
  readonly kind: PartyId;
  readonly index: number;
  readonly clock: SharedValue<number>;
  readonly width: number;
  readonly height: number;
}

function Piece({ kind, index, clock, width, height }: PieceProps) {
  const { party } = useTheme();
  const last = LAST_START[kind];
  const start = last * scatter(index, 1);
  const x = width * scatter(index, 2);
  const sway = 36 * (index % 2 === 0 ? 1 : -1);
  const turns = 360 * (0.5 + scatter(index, 3)) * (index % 2 === 0 ? 1 : -1);
  const home = height * (BOARD - 0.2 + 0.5 * scatter(index, 4));
  // Confetti: how hard it is thrown up, and how much of that gravity takes back to end below the screen.
  const toss = height * (0.9 + scatter(index, 4));
  const gravity = toss + height * (1.1 - BOARD);

  const animated = useAnimatedStyle(() => {
    const t = Math.min(Math.max((clock.get() - start) / (1 - last), 0), 1);
    const wave = Math.sin(t * Math.PI * 3);
    if (kind === 'fireflies') {
      // Rise from the board, glowing on and off.
      return {
        opacity: Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.cos(t * Math.PI * 6)),
        transform: [{ translateX: x + sway * wave }, { translateY: home - 180 * t }],
      };
    }
    if (kind === 'confetti') {
      // Bursts out of the board, then flutters down.
      return {
        opacity: t === 0 || t === 1 ? 0 : 1,
        transform: [
          { translateX: width / 2 + (x - width / 2) * 1.3 * Math.min(t * 2.2, 1) + 10 * wave },
          { translateY: height * BOARD - toss * t + gravity * t * t },
          { rotate: `${turns * t}deg` },
          { scaleY: Math.cos(t * Math.PI * 7) },
        ],
      };
    }
    return {
      opacity: t === 0 || t === 1 ? 0 : 1,
      transform: [
        { translateX: x + sway * wave },
        { translateY: -40 + (height + 80) * t },
        { rotate: `${turns * t}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.piece, pieceStyle(kind, index, party), animated]}>
      <Core kind={kind} />
    </Animated.View>
  );
}

/** Where the pieces sit in the still picture, as shares of its size. */
const STILL = [
  [0.08, 0.1],
  [0.58, 0.02],
  [0.34, 0.38],
  [0.04, 0.66],
  [0.66, 0.6],
] as const;

/** A still picture of a celebration, for Achievements. */
export function CelebrationPicture({ id, size }: { readonly id: Exclude<CelebrationId, 'hop'>; readonly size: number }) {
  const { party } = useTheme();
  if (id === 'disco') return <DiscoBallPicture size={size} />;
  return (
    <View style={{ width: size, height: size }}>
      {STILL.map(([left, top], i) => (
        <View
          key={i}
          style={[
            styles.piece,
            pieceStyle(id, i, party, size / 72),
            { left: left * size, top: top * size, transform: [{ rotate: `${i * 40 - 60}deg` }] },
          ]}>
          <Core kind={id} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  piece: {
    position: 'absolute',
  },
  core: {
    width: '45%',
    height: '45%',
    borderRadius: 20,
  },
});
