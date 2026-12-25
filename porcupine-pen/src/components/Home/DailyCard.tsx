import { useId } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Mascot } from '@/components/UI/Mascot';
import { formatDuration } from '@/core/format';
import { dailySize } from '@/core/levelRegistry';
import { MODES, type DailyMode } from '@/core/packs';
import { makeStyles, useTheme } from '@/constants/theme';

interface DailyCardProps {
  readonly mode: DailyMode;
  /** Date key (YYYY-MM-DD) of the puzzle. */
  readonly day: string;
  readonly bestMs: number | null;
  readonly started: boolean;
  readonly onPress: () => void;
}

/** One of a day's puzzles: a colourful poster with the porcupine and a big call to action. */
export function DailyCard({ mode, day, bestMs, started, onPress }: DailyCardProps) {
  const theme = useTheme();
  const styles = useStyles();
  const size = dailySize(mode, day);
  const [from, to] = theme.daily[mode];
  const solved = bestMs !== null;
  const action = solved ? `✓ ${formatDuration(bestMs)}` : started ? 'Continue' : 'Play';
  const status = solved ? `solved in ${formatDuration(bestMs)}` : started ? 'in progress' : 'ready to play';
  const mood = solved ? 'happy' : 'calm';
  const hops = solved ? 0 : 2;
  // Unique per card: on the web, two screens sharing an id would lose the gradient.
  const gradientId = `daily${useId().replace(/\W/g, '')}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Daily ${MODES[mode].label}, ${size} by ${size}, ${status}`}
      style={({ pressed }) => [styles.card, { backgroundColor: to }, pressed && styles.pressed]}>
      <View style={styles.art}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          <Circle cx="100%" cy="0" r={64} fill={theme.onDaily} opacity={0.1} />
          <Circle cx="0" cy="100%" r={84} fill={theme.onDaily} opacity={0.07} />
        </Svg>
      </View>
      <View style={[styles.disc, { backgroundColor: theme.regions[mode === 'classic' ? 2 : 1] }]}>
        {mode === 'classic' ? (
          <Mascot size={48} mood={mood} hops={hops} delayMs={400} />
        ) : (
          <View style={styles.pair}>
            <Mascot size={38} mood={mood} hops={hops} delayMs={650} />
            <Mascot size={29} mood={mood} hops={hops} delayMs={800} baby />
          </View>
        )}
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{MODES[mode].label}</Text>
        <Text style={styles.detail}>
          {size}×{size} · {mode === 'classic' ? '1 each' : '2 each'}
        </Text>
      </View>
      <View style={[styles.action, solved && styles.actionDone]}>
        <Text style={[styles.actionLabel, { color: solved ? theme.onDaily : to }]}>{action}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 20,
    overflow: 'hidden',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  art: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  disc: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 35,
  },
  pair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: -7,
  },
  text: {
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: theme.onDaily,
  },
  detail: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.onDaily,
  },
  action: {
    alignSelf: 'stretch',
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.onDaily,
  },
  actionDone: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: theme.onDaily,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
}));
