import { Pressable, Text, View } from 'react-native';

import { Mascot } from '@/components/UI/Mascot';
import { makeStyles, Spacing } from '@/constants/theme';
import { sundayIdForDay } from '@/core/levelRegistry';
import { SUNDAY_SIZE } from '@/core/pool/sundays';
import { hasMoves } from '@/core/puzzle';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

import { dailyStatus } from './DailyCard';

/** The Underpass that comes on top of the dailies on Sundays. Nothing on other days. */
export function SundayCard({ day }: { readonly day: string }) {
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { completed, games, settings } = useProgress().progress;
  const id = sundayIdForDay(day);
  if (!id) return null;
  const bestMs = completed[id]?.bestMs ?? null;
  const { action, status } = dailyStatus(bestMs, hasMoves(games[id]?.board ?? []), settings.relaxed);
  return (
    <Pressable
      onPress={() => navigation.openLevel(id)}
      accessibilityRole="button"
      accessibilityLabel={`Sunday Underpass, ${SUNDAY_SIZE} by ${SUNDAY_SIZE}, ${status}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Mascot size={40} mood={bestMs === null ? 'calm' : 'happy'} hops={bestMs === null ? 2 : 0} delayMs={900} />
      <View style={styles.text}>
        <Text style={styles.title}>Sunday Underpass</Text>
        <Text style={styles.detail}>
          {SUNDAY_SIZE}×{SUNDAY_SIZE} · once a week
        </Text>
      </View>
      <Text style={styles.action}>{action}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.text,
  },
  detail: {
    fontSize: 13,
    color: theme.textMuted,
  },
  action: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.accent,
  },
  pressed: {
    opacity: 0.75,
  },
}));
