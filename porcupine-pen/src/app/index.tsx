import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyCard } from '@/components/Home/DailyCard';
import { StreakStrip } from '@/components/Home/StreakStrip';
import { PorcupineIcon } from '@/components/UI/PorcupineIcon';
import { Segmented } from '@/components/UI/Segmented';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { LESSONS } from '@/core/academy';
import { formatDuration } from '@/core/format';
import { dailyLevelId, dateKey, endlessKey, formatDayLabel, levelCount } from '@/core/levelRegistry';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  LEVELS_PER_LIST,
  MODE_LIST,
  MODES,
  type Mode,
} from '@/core/packs';
import { dailyShareText } from '@/core/share';
import { computeStreak, onTimeIds, recentDays } from '@/core/streak';
import type { Difficulty } from '@/core/types';
import { makeStyles, regionColor, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { shareText } from '@/services/share';
import { useProgress } from '@/store/ProgressContext';

const MAX_WIDTH = 520;

export default function HomeScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const { progress, updateSettings } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('classic');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  const today = new Date();
  const solvedIds = Object.keys(progress.completed);
  const streakIds = onTimeIds(progress.completed);
  const streak = computeStreak(streakIds, today);
  const lessonsDone = LESSONS.filter((lesson) => progress.lessonsDone.includes(lesson.id)).length;
  const shareable = dailyShareText(dateKey(today), progress.completed, streak.current);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.brand}>
              <PorcupineIcon size={40} />
              <Text style={styles.title} accessibilityRole="header">
                Porcupine Pen
              </Text>
            </View>
            <Pressable
              onPress={() => setSettingsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={8}
              style={({ pressed }) => [styles.gear, pressed && styles.pressedWell]}>
              <Text style={styles.gearGlyph}>⚙︎</Text>
            </Pressable>
          </View>

          {/* Daily challenges + streak */}
          <Section title="Today’s puzzles" aside={
              <Pressable
                onPress={navigation.openCalendar}
                accessibilityRole="button"
                accessibilityLabel="Daily calendar"
                hitSlop={8}
                style={({ pressed }) => [styles.calendar, pressed && styles.pressed]}>
                <Text style={styles.calendarLabel}>📅 {formatDayLabel(dateKey(today))} ›</Text>
              </Pressable>
            }>
            <View style={styles.dailies}>
              {MODE_LIST.map((dailyMode) => {
                const id = dailyLevelId(dailyMode, today);
                return (
                  <DailyCard
                    key={dailyMode}
                    mode={dailyMode}
                    bestMs={progress.completed[id]?.bestMs ?? null}
                    started={progress.games[id]?.board.some((c) => c !== 'empty') ?? false}
                    onPress={() => navigation.openLevel(id)}
                  />
                );
              })}
            </View>
            <StreakStrip
              streak={streak}
              days={recentDays(streakIds, streak.frozen, today, 7)}
              onShare={shareable ? () => shareText(shareable) : null}
            />
          </Section>

          <Pressable
            onPress={navigation.openAcademy}
            accessibilityRole="button"
            accessibilityLabel={`Porcupine Academy, ${lessonsDone} of ${LESSONS.length} lessons done`}
            style={({ pressed }) => [styles.academy, pressed && styles.pressed]}>
            <Text style={styles.academyIcon}>🎓</Text>
            <View style={styles.academyText}>
              <Text style={styles.academyTitle}>Porcupine Academy</Text>
              <Text style={styles.sectionSubtitle}>
                {lessonsDone === 0
                  ? 'Learn the tricks in short lessons'
                  : lessonsDone === LESSONS.length
                    ? 'All lessons done ✓'
                    : `${lessonsDone} of ${LESSONS.length} lessons done`}
              </Text>
            </View>
            <Text style={styles.academyArrow}>›</Text>
          </Pressable>

          <Segmented
            accessibilityLabel="Game mode"
            options={MODE_LIST.map((m) => ({ value: m, label: m === 'classic' ? 'Classic · 1 per pen' : 'Twins · 2 per pen' }))}
            value={mode}
            onChange={setMode}
          />
          <Text style={styles.rule}>{MODES[mode].rule}</Text>

          {/* Level packs */}
          <Section title="Levels" subtitle={`Up to ${LEVELS_PER_LIST} easy, medium and hard levels per size.`}>
            <View style={styles.tiles}>
              {MODES[mode].packSizes.map((size, i) => {
                const prefix = `${mode}-${size}-`;
                const solved = solvedIds.filter(
                  (id) => id.startsWith(prefix) && /^(easy|medium|hard)-\d+$/.test(id.slice(prefix.length)),
                ).length;
                const total = DIFFICULTIES.reduce((sum, d) => sum + levelCount(mode, size, d), 0);
                return (
                  <Pressable
                    key={size}
                    onPress={() => navigation.openPack(mode, size)}
                    accessibilityRole="button"
                    accessibilityLabel={`${MODES[mode].label} ${size} by ${size} levels, ${solved} of ${total} solved`}
                    style={({ pressed }) => [
                      styles.tile,
                      // Each size looks like a pen on the board.
                      styles.penTile,
                      { backgroundColor: regionColor(theme, i) },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.tileSize}>
                      {size}×{size}
                    </Text>
                    <Text style={[styles.tileStats, styles.penTileStats]}>
                      {solved}/{total}
                    </Text>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${Math.max(solved > 0 ? 2 : 0, (solved / total) * 100)}%` }]} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Section>

          {/* Endless */}
          <Section title="Endless" subtitle="Fresh puzzles, as many as you like.">
            <Segmented
              accessibilityLabel="Endless difficulty"
              options={DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))}
              value={difficulty}
              onChange={setDifficulty}
            />
            <View style={styles.tiles}>
              {MODES[mode].endlessSizes.map((size) => {
                const record = progress.endless[endlessKey(mode, size, difficulty)];
                const inProgress = !!record?.currentId;
                const solved = record?.solved ?? 0;
                return (
                  <Pressable
                    key={size}
                    onPress={() => navigation.openEndless(mode, size, difficulty)}
                    accessibilityRole="button"
                    accessibilityLabel={`Endless ${size} by ${size}, ${inProgress ? 'continue' : 'new puzzle'}, ${solved} solved`}
                    style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
                    <Text style={styles.tileSize}>
                      {size}×{size}
                    </Text>
                    <Text style={styles.tileAction}>{inProgress ? 'Continue' : 'New'}</Text>
                    <Text style={styles.tileStats}>
                      {solved} solved
                      {record?.bestMs != null ? `\nbest ${formatDuration(record.bestMs)}` : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        </View>
      </ScrollView>

      <SettingsModal
        visible={settingsOpen}
        settings={progress.settings}
        onChange={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </SafeAreaView>
  );
}

function Section({
  title,
  subtitle,
  aside,
  children,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
        {aside}
      </View>
      {children}
    </View>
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
    maxWidth: MAX_WIDTH,
    gap: Spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.text,
  },
  gear: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  gearGlyph: {
    fontSize: 24,
    color: theme.textMuted,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionHeaderText: {
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.text,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: theme.textMuted,
  },
  calendar: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: theme.well,
  },
  calendarLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.text,
  },
  academy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
    borderWidth: 2,
    borderColor: theme.accent,
  },
  academyIcon: {
    fontSize: 30,
  },
  academyText: {
    flex: 1,
  },
  academyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  academyArrow: {
    fontSize: 28,
    color: theme.accent,
  },
  dailies: {
    flexDirection: 'row',
    gap: 12,
  },
  rule: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.textMuted,
    marginTop: -Spacing.sm,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: Spacing.sm,
    borderRadius: 18,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  penTile: {
    borderWidth: 2,
    borderColor: theme.penBorder,
  },
  penTileStats: {
    fontWeight: '600',
    color: theme.text,
  },
  tileSize: {
    fontSize: 23,
    fontWeight: '900',
    color: theme.text,
  },
  tileAction: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
  },
  tileStats: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.textMuted,
    textAlign: 'center',
  },
  progressTrack: {
    alignSelf: 'stretch',
    height: 6,
    marginTop: 4,
    marginHorizontal: Spacing.sm,
    borderRadius: 3,
    backgroundColor: theme.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.accent,
  },
  pressed: {
    opacity: 0.75,
  },
  pressedWell: {
    backgroundColor: theme.well,
  },
}));
