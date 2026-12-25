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

type PartyId = Exclude<CelebrationId, 'hop'>;

const DURATION_MS = 4000;
const PIECES: Readonly<Record<PartyId, number>> = { leaves: 24, confetti: 36, fireflies: 22 };
/** Share of the time by which the last piece has started; each one then takes the rest. */
const LAST_START = 0.4;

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

/** Plays once over everything around it, then stays invisible. Nothing with the system's Reduce Motion on. */
export function Celebration({ id }: { readonly id: CelebrationId }) {
  const reduceMotion = useReducedMotion();
  return id === 'hop' || reduceMotion ? null : <Party key={id} kind={id} />;
}

function Party({ kind }: { readonly kind: PartyId }) {
  const { width, height } = useWindowDimensions();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(withTiming(1, { duration: DURATION_MS, easing: Easing.linear }));
    return () => cancelAnimation(progress);
  }, [progress]);

  return (
    <View style={styles.layer} aria-hidden>
      {Array.from({ length: PIECES[kind] }, (_, i) => (
        <Piece key={i} kind={kind} index={i} progress={progress} width={width} height={height} />
      ))}
    </View>
  );
}

interface PieceProps {
  readonly kind: PartyId;
  readonly index: number;
  readonly progress: SharedValue<number>;
  readonly width: number;
  readonly height: number;
}

function Piece({ kind, index, progress, width, height }: PieceProps) {
  const { party } = useTheme();
  const start = LAST_START * scatter(index, 1);
  const x = width * scatter(index, 2);
  const sway = (kind === 'confetti' ? 14 : 36) * (index % 2 === 0 ? 1 : -1);
  const turns = 360 * (0.5 + scatter(index, 3)) * (index % 2 === 0 ? 1 : -1);
  const home = height * (0.15 + 0.8 * scatter(index, 4));

  const animated = useAnimatedStyle(() => {
    const t = Math.min(Math.max((progress.get() - start) / (1 - LAST_START), 0), 1);
    const wave = Math.sin(t * Math.PI * 3);
    if (kind === 'fireflies') {
      // Drift up from where they sit, glowing on and off.
      return {
        opacity: Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.cos(t * Math.PI * 6)),
        transform: [{ translateX: x + sway * wave }, { translateY: home - 140 * t }],
      };
    }
    return {
      opacity: t === 0 || t === 1 ? 0 : 1,
      transform: [
        { translateX: x + sway * wave },
        { translateY: -40 + (height + 80) * t },
        { rotate: `${turns * t}deg` },
        // Confetti turns over as it falls.
        { scaleY: kind === 'confetti' ? Math.cos(t * Math.PI * 7) : 1 },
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

/** A still picture of a celebration, for Settings and Achievements. */
export function CelebrationPicture({ id, size }: { readonly id: PartyId; readonly size: number }) {
  const { party } = useTheme();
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
