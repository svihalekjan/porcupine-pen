import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';

import { useTheme } from '@/constants/theme';

const BALL = 76;
const TILES = 6;
const TILE = BALL / TILES;
const LIGHTS = 12;

interface DiscoPartyProps {
  readonly clock: SharedValue<number>;
  readonly width: number;
  readonly height: number;
}

/** A glitter ball comes down and coloured lights wander about. They glide and never flash, to be safe for everyone. */
export function DiscoParty({ clock, width, height }: DiscoPartyProps) {
  const drop = useSafeAreaInsets().top + 14;
  const { party } = useTheme();
  const hang = useAnimatedStyle(() => {
    const p = clock.get();
    // Down in the first tenth, up again in the last one.
    const out = 1 - Math.min(Math.max(Math.min(p, 1 - p) * 10, 0), 1);
    return { opacity: p === 0 || p === 1 ? 0 : 1, transform: [{ translateY: -(drop + BALL + 10) * out * out }] };
  });
  const spin = useAnimatedStyle(() => ({ transform: [{ translateX: -BALL * (1 - ((clock.get() * 3) % 1)) }] }));
  return (
    <>
      {Array.from({ length: LIGHTS }, (_, i) => (
        <Light key={i} index={i} clock={clock} width={width} height={height} />
      ))}
      <Animated.View style={[styles.hang, { left: width / 2 - BALL / 2 }, hang]}>
        <View style={[styles.string, { height: drop, backgroundColor: party.ball[0] }]} />
        <View style={[styles.ball, { borderColor: party.ball[0], backgroundColor: party.ball[0] }]}>
          <Animated.View style={spin}>
            <Tiles colors={party.ball} />
          </Animated.View>
          <View style={styles.shine} />
        </View>
      </Animated.View>
    </>
  );
}

/** Two equal halves side by side, so sliding by one half looks like endless turning. */
function Tiles({ colors }: { readonly colors: readonly string[] }) {
  return (
    <Svg width={BALL * 2} height={BALL}>
      {Array.from({ length: TILES * TILES * 2 }, (_, i) => {
        const column = i % (TILES * 2);
        const row = Math.floor(i / (TILES * 2));
        const color = colors[((column % TILES) * 5 + row * 7 + (row % 2) * 2) % colors.length];
        return (
          <Rect key={i} x={column * TILE + 0.75} y={row * TILE + 0.75} width={TILE - 1.5} height={TILE - 1.5} fill={color} />
        );
      })}
    </Svg>
  );
}

function Light({ index, clock, width, height }: DiscoPartyProps & { readonly index: number }) {
  const { party } = useTheme();
  const size = 64 + ((index * 37) % 56);
  const angle = index * 2.4;
  const speed = (index % 2 === 0 ? 1 : -1) * (3 + (index % 3));
  const animated = useAnimatedStyle(() => {
    const p = clock.get();
    return {
      opacity: 0.34 * Math.min(Math.max(Math.min(p, 1 - p) * 8, 0), 1),
      transform: [
        { translateX: width * (0.5 + 0.46 * Math.sin(angle + speed * p)) - size / 2 },
        { translateY: height * (0.45 + 0.4 * Math.cos(angle * 1.7 + speed * p)) - size / 2 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.light,
        { width: size, height: size, borderRadius: size, backgroundColor: party.lights[index % party.lights.length] },
        animated,
      ]}
    />
  );
}

/** The ball on its own, for Achievements. */
export function DiscoBallPicture({ size }: { readonly size: number }) {
  const { party } = useTheme();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.ball, { borderColor: party.ball[0], backgroundColor: party.ball[0], transform: [{ scale: (size * 0.85) / BALL }] }]}>
        <Tiles colors={party.ball} />
        <View style={styles.shine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hang: {
    position: 'absolute',
    top: 0,
    alignItems: 'center',
  },
  string: {
    width: 2,
  },
  ball: {
    width: BALL,
    height: BALL,
    borderRadius: BALL / 2,
    borderWidth: 2,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: BALL * 0.12,
    left: BALL * 0.16,
    width: BALL * 0.3,
    height: BALL * 0.22,
    borderRadius: BALL,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    transform: [{ rotate: '-35deg' }],
  },
  light: {
    position: 'absolute',
  },
});
