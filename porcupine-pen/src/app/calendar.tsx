import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { DailyCard } from '@/components/Home/DailyCard';
import { SundayCard } from '@/components/Home/SundayCard';
import { SundayStamp } from '@/components/Home/SundayStamp';
import { ArrowButton } from '@/components/UI/ArrowButton';
import { Icon } from '@/components/UI/Icon';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { addMonths, compareMonths, monthOf, monthTitle, monthWeeks } from '@/core/calendar';
import { dailyIdForDay, dateKey, FIRST_DAILY, formatDayLabel, sundayIdForDay } from '@/core/levelRegistry';
import { DAILY_MODES, MODES } from '@/core/packs';
import { hasMoves } from '@/core/puzzle';
import { computeStreak, onTimeIds } from '@/core/streak';
import { Screen } from '@/components/UI/Screen';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useAnnouncement } from '@/hooks/useScreenReader';
import { useToday } from '@/hooks/useToday';
import { useProgress } from '@/store/ProgressContext';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** /calendar: every daily so far by month, with a dot per solved puzzle; past days can be played. */
export default function CalendarScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress } = useProgress();
  const today = useToday();
  const todayKey = dateKey(today);
  const [selected, setSelected] = useState(todayKey);
  const [month, setMonth] = useState(() => monthOf(todayKey));
  useAnnouncement(monthTitle(month));
  const { frozen } = computeStreak(onTimeIds(progress.completed), today);
  const canGoBack = compareMonths(month, monthOf(FIRST_DAILY)) > 0;
  const canGoForward = compareMonths(month, monthOf(todayKey)) < 0;

  const renderDay = (key: string) => {
    // Date keys sort like dates.
    const available = key >= FIRST_DAILY && key <= todayKey;
    const solved = DAILY_MODES.map((mode) => !!progress.completed[dailyIdForDay(mode, key)]);
    const names: string[] = DAILY_MODES.filter((_, i) => solved[i]).map((mode) => MODES[mode].label);
    const sunday = available ? sundayIdForDay(key) : null;
    const sundaySolved = sunday !== null && !!progress.completed[sunday];
    if (sundaySolved) names.push('Sunday Underpass');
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
            DAILY_MODES.map((mode, i) => (
              <View
                key={mode}
                style={[
                  styles.dot,
                  { borderColor: isSelected ? theme.onAccent : theme.daily[mode].dot },
                  solved[i] && { backgroundColor: isSelected ? theme.onAccent : theme.daily[mode].dot },
                ]}
              />
            ))
          ) : null}
          {sunday ? <SundayStamp solved={sundaySolved} color={isSelected ? theme.onAccent : theme.accent} /> : null}
        </View>
      </Pressable>
    );
  };

  return (
    <Screen style={styles.screen}>
      <ScreenHeader title="Daily calendar" onBack={navigation.back} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.monthRow}>
              <ArrowButton
                direction="back"
                label="Previous month"
                disabled={!canGoBack}
                onPress={() => setMonth(addMonths(month, -1))}
              />
              <Text style={styles.month}>
                {monthTitle(month)}
              </Text>
              <ArrowButton
                direction="forward"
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
              {DAILY_MODES.map((mode) => (
                <View key={mode} style={styles.legendItem}>
                  <View
                    style={[styles.dot, { borderColor: theme.daily[mode].dot, backgroundColor: theme.daily[mode].dot }]}
                  />
                  <Text style={styles.note}>{MODES[mode].label} solved</Text>
                </View>
              ))}
              <View style={styles.legendItem}>
                <SundayStamp solved color={theme.accent} />
                <Text style={styles.note}>Sunday solved</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            {selected === todayKey ? 'Today' : formatDayLabel(selected)}
          </Text>
          <View style={styles.dailies}>
            {DAILY_MODES.map((mode) => {
              const id = dailyIdForDay(mode, selected);
              return (
                <DailyCard
                  key={mode}
                  mode={mode}
                  day={selected}
                  bestMs={progress.completed[id]?.bestMs ?? null}
                  relaxed={progress.settings.relaxed}
                  started={hasMoves(progress.games[id]?.board ?? [])}
                  onPress={() => navigation.openLevel(id)}
                />
              );
            })}
          </View>
          <SundayCard day={selected} />
          {selected !== todayKey ? (
            <Text style={styles.note}>Past puzzles are just for fun: only today’s count for your streak.</Text>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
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
  card: {
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: 20,
    backgroundColor: theme.surface,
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
    flexWrap: 'wrap',
    columnGap: Spacing.md,
    rowGap: Spacing.xs,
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
}));
