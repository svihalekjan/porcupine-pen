import { Pressable, Text, View } from 'react-native';

import type { DayStatus, Streak } from '@/core/streak';
import { Icon } from '@/components/UI/Icon';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';

interface StreakStripProps {
  readonly streak: Streak;
  /** The last week, ending today. */
  readonly days: readonly DayStatus[];
  /** Shares today's result; null until a daily is solved. */
  readonly onShare: (() => void) | null;
}

/** The daily streak: a flame with the count, the last seven days, the freeze, and sharing. */
export function StreakStrip({ streak, days, onShare }: StreakStripProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { current, best, solvedToday, freezeInDays } = streak;
  const savedYesterday = days.at(-2)?.status === 'frozen';
  const message = solvedToday
    ? best > current
      ? `Best: ${best}`
      : 'Your best yet!'
    : current > 0
      ? 'Play today to keep it'
      : 'Solve one today';
  const freeze =
    savedYesterday && !solvedToday
      ? 'A freeze saved your streak yesterday'
      : freezeInDays === 0
        ? 'Freeze ready: covers one missed day'
        : `Next freeze in ${freezeInDays} ${freezeInDays === 1 ? 'day' : 'days'}`;
  return (
    <View style={styles.strip}>
      <View
        style={styles.row}
        accessible
        accessibilityLabel={`Streak: ${current} ${current === 1 ? 'day' : 'days'}, best ${best}. ${message}`}>
        <View style={current === 0 && styles.flameOut}>
          <Icon name="flame" size={32} color={theme.accent} />
        </View>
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
              {day.status === 'frozen' ? (
                <Icon name="snowflake" size={14} color={theme.accent} />
              ) : (
                <View
                  style={[styles.dot, day.isToday && styles.dotToday, day.status === 'solved' && styles.dotSolved]}
                />
              )}
            </View>
          ))}
        </View>
      </View>
      {current > 0 ? (
        <View style={styles.footer}>
          <Icon name="snowflake" size={16} color={theme.textMuted} />
          <Text style={[styles.message, styles.text]}>{freeze}</Text>
          {onShare ? (
            <Pressable
              onPress={onShare}
              accessibilityRole="button"
              accessibilityLabel="Share today’s result"
              hitSlop={6}
              style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
              <Text style={styles.shareLabel}>Share</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  strip: {
    gap: Spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.well,
  },
  share: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: 18,
    backgroundColor: theme.accent,
  },
  shareLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.onAccent,
  },
  pressed: {
    opacity: 0.7,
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
