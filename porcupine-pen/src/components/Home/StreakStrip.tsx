import { Text, View } from 'react-native';

import type { DayStatus, Streak } from '@/core/streak';
import { makeStyles, Spacing } from '@/constants/theme';

interface StreakStripProps {
  readonly streak: Streak;
  /** The last week, ending today. */
  readonly days: readonly DayStatus[];
}

/** The daily streak: a flame with the count, and a dot for each of the last seven days. */
export function StreakStrip({ streak, days }: StreakStripProps) {
  const styles = useStyles();
  const { current, best, solvedToday } = streak;
  const message = solvedToday
    ? best > current
      ? `Best: ${best}`
      : 'Your best yet!'
    : current > 0
      ? 'Play today to keep it'
      : 'Solve one today';
  return (
    <View
      style={styles.strip}
      accessible
      accessibilityLabel={`Streak: ${current} ${current === 1 ? 'day' : 'days'}, best ${best}. ${message}`}>
      <Text style={[styles.flame, current === 0 && styles.flameOut]}>🔥</Text>
      <View style={styles.text}>
        <Text style={styles.count}>
          {current} {current === 1 ? 'day' : 'days'}
        </Text>
        <Text style={styles.message}>{message}</Text>
      </View>
      <View style={styles.days}>
        {days.map((day) => (
          <View key={day.key} style={styles.day}>
            <Text style={[styles.letter, day.isToday && styles.letterToday]}>{day.letter}</Text>
            <View style={[styles.dot, day.isToday && styles.dotToday, day.solved && styles.dotSolved]} />
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  flame: {
    fontSize: 28,
  },
  flameOut: {
    opacity: 0.35,
  },
  text: {
    flex: 1,
  },
  count: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  message: {
    fontSize: 13,
    color: theme.textMuted,
  },
  days: {
    flexDirection: 'row',
    gap: 6,
  },
  day: {
    alignItems: 'center',
    gap: 4,
  },
  letter: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.textMuted,
  },
  letterToday: {
    fontWeight: '900',
    color: theme.text,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.well,
  },
  dotToday: {
    borderWidth: 2,
    borderColor: theme.accent,
  },
  dotSolved: {
    backgroundColor: theme.accent,
  },
}));
