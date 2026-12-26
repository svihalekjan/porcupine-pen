import { Pressable, Text, View } from 'react-native';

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
  /** Leave the time out. */
  readonly relaxed: boolean;
  readonly started: boolean;
  readonly onPress: () => void;
}

/** What a puzzle's card shows and what screen readers say about it. */
export function dailyStatus(bestMs: number | null, started: boolean, relaxed: boolean) {
  if (bestMs === null) return started ? { action: 'Continue', status: 'in progress' } : { action: 'Play', status: 'ready to play' };
  if (relaxed) return { action: '✓ Solved', status: 'solved' };
  const time = formatDuration(bestMs);
  return { action: `✓ ${time}`, status: `solved in ${time}` };
}

/** One of a day's puzzles: a flat card with a character and what to do. */
export function DailyCard({ mode, day, bestMs, relaxed, started, onPress }: DailyCardProps) {
  const theme = useTheme();
  const styles = useStyles();
  const size = dailySize(mode, day);
  const solved = bestMs !== null;
  const { action, status } = dailyStatus(bestMs, started, relaxed);
  const mood = solved ? 'happy' : 'calm';
  const hops = solved ? 0 : 2;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Daily ${MODES[mode].label}, ${size} by ${size}, ${status}`}
      style={({ pressed }) => [styles.card, { backgroundColor: theme.daily[mode].card }, pressed && styles.pressed]}>
      <View style={styles.cast}>
        {mode === 'classic' ? (
          <Mascot size={48} mood={mood} hops={hops} delayMs={400} />
        ) : (
          <View style={styles.pair}>
            <Mascot size={38} mood={mood} hops={hops} delayMs={650} />
            <Mascot size={34} mood={mood} hops={hops} delayMs={800} />
          </View>
        )}
      </View>
      <View style={styles.text}>
        <Text style={styles.title}>{MODES[mode].label}</Text>
        <Text style={styles.detail}>
          {size}×{size} · {mode === 'classic' ? '1 each' : '2 each'}
        </Text>
      </View>
      <Text style={styles.action}>{action}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    padding: 14,
    borderRadius: 20,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
  },
  cast: {
    height: 56,
    justifyContent: 'center',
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
    fontWeight: '800',
    color: theme.onDaily,
  },
  detail: {
    fontSize: 13,
    color: theme.onDaily,
    opacity: 0.8,
  },
  action: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.onDaily,
  },
}));
