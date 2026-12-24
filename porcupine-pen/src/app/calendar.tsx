import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyCard } from '@/components/Home/DailyCard';
import { Icon } from '@/components/UI/Icon';
import { addMonths, compareMonths, monthOf, monthTitle, monthWeeks } from '@/core/calendar';
import { dailyIdForDay, dateKey, FIRST_DAILY, formatDayLabel } from '@/core/levelRegistry';
import { MODE_LIST, MODES } from '@/core/packs';
import { computeStreak, onTimeIds } from '@/core/streak';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** /calendar: every daily so far by month, with a dot per solved puzzle; past days can be played. */
export default function CalendarScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress } = useProgress();
  const today = new Date();
  const todayKey = dateKey(today);
  const [selected, setSelected] = useState(todayKey);
  const [month, setMonth] = useState(() => monthOf(todayKey));
  const { frozen } = computeStreak(onTimeIds(progress.completed), today);
  const canGoBack = compareMonths(month, monthOf(FIRST_DAILY)) > 0;
  const canGoForward = compareMonths(month, monthOf(todayKey)) < 0;

  const renderDay = (key: string) => {
    // Date keys sort like dates.
    const available = key >= FIRST_DAILY && key <= todayKey;
    const solved = MODE_LIST.map((mode) => !!progress.completed[dailyIdForDay(mode, key)]);
    const names = MODE_LIST.filter((_, i) => solved[i]).map((mode) => MODES[mode].label);
    const isFrozen = frozen.has(key);
    const isSelected = key === selected;
    return (
      <Pressable
        disabled={!available}
        onPress={() => setSelected(key)}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected, disabled: !available }}
        accessibilityLabel={[
          formatDayLabel(key),
          key === todayKey ? 'today' : null,
          available ? (names.length > 0 ? `${names.join(' and ')} solved` : 'not solved') : 'not available',
          isFrozen ? 'streak freeze used' : null,
        ]
          .filter(Boolean)
          .join(', ')}
        style={({ pressed }) => [
          styles.day,
          available && styles.dayAvailable,
          key === todayKey && styles.dayToday,
          isSelected && styles.daySelected,
          pressed && styles.pressed,
        ]}>
        <Text style={[styles.dayNumber, !available && styles.dayNumberOff, isSelected && styles.onSelected]}>
          {Number(key.slice(8))}
        </Text>
        <View style={styles.dots}>
          {isFrozen && !solved.some(Boolean) ? (
            <Icon name="snowflake" size={12} color={isSelected ? theme.onAccent : theme.accent} />
          ) : available ? (
            MODE_LIST.map((mode, i) => (
              <View
                key={mode}
                style={[
                  styles.dot,
                  { borderColor: isSelected ? theme.onAccent : theme.daily[mode][0] },
                  solved[i] && { backgroundColor: isSelected ? theme.onAccent : theme.daily[mode][0] },
                ]}
              />
            ))
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.header}>
            <ArrowButton glyph="‹" label="Back" onPress={navigation.back} />
            <Text style={styles.title} accessibilityRole="header">
              Daily calendar
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.monthRow}>
              <ArrowButton
                glyph="‹"
                label="Previous month"
                disabled={!canGoBack}
                onPress={() => setMonth(addMonths(month, -1))}
              />
              <Text style={styles.month} accessibilityLiveRegion="polite">
                {monthTitle(month)}
              </Text>
              <ArrowButton
                glyph="›"
                label="Next month"
                disabled={!canGoForward}
                onPress={() => setMonth(addMonths(month, 1))}
              />
            </View>
            <View style={styles.week}>
              {WEEKDAYS.map((name) => (
                <Text key={name} style={styles.weekday}>
                  {name}
                </Text>
              ))}
            </View>
            {monthWeeks(month).map((week, w) => (
              <View key={w} style={styles.week}>
                {week.map((key, d) => (
                  <View key={key ?? d} style={styles.slot}>
                    {key ? renderDay(key) : null}
                  </View>
                ))}
              </View>
            ))}
            <View style={styles.legend}>
              {MODE_LIST.map((mode) => (
                <View key={mode} style={styles.legendItem}>
                  <View
                    style={[styles.dot, { borderColor: theme.daily[mode][0], backgroundColor: theme.daily[mode][0] }]}
                  />
                  <Text style={styles.note}>{MODES[mode].label} solved</Text>
                </View>
              ))}
            </View>
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            {selected === todayKey ? 'Today' : formatDayLabel(selected)}
          </Text>
          <View style={styles.dailies}>
            {MODE_LIST.map((mode) => {
              const id = dailyIdForDay(mode, selected);
              return (
                <DailyCard
                  key={mode}
                  mode={mode}
                  day={selected}
                  bestMs={progress.completed[id]?.bestMs ?? null}
                  started={progress.games[id]?.board.some((c) => c !== 'empty') ?? false}
                  onPress={() => navigation.openLevel(id)}
                />
              );
            })}
          </View>
          {selected !== todayKey ? (
            <Text style={styles.note}>Past puzzles are just for fun: only today’s count for your streak.</Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ArrowButton({
  glyph,
  label,
  disabled = false,
  onPress,
}: {
  readonly glyph: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={6}
      style={({ pressed }) => [styles.arrow, pressed && styles.pressedWell, disabled && styles.arrowOff]}>
      <Text style={styles.arrowGlyph}>{glyph}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scroll: {
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    marginLeft: -Spacing.sm,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
  arrow: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  arrowOff: {
    opacity: 0.25,
  },
  arrowGlyph: {
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
    color: theme.textMuted,
  },
  card: {
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  month: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  week: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: theme.textMuted,
    textAlign: 'center',
  },
  slot: {
    flex: 1,
    padding: 2,
  },
  day: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dayAvailable: {
    backgroundColor: theme.background,
  },
  dayToday: {
    borderColor: theme.accent,
  },
  daySelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
  },
  dayNumberOff: {
    fontWeight: '500',
    color: theme.textMuted,
    opacity: 0.5,
  },
  onSelected: {
    color: theme.onAccent,
  },
  dots: {
    height: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.text,
  },
  dailies: {
    flexDirection: 'row',
    gap: 12,
  },
  note: {
    fontSize: 13,
    color: theme.textMuted,
  },
  pressed: {
    opacity: 0.7,
  },
  pressedWell: {
    backgroundColor: theme.well,
  },
}));
