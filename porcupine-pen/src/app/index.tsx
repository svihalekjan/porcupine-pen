import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ContinueCard } from '@/components/Home/ContinueCard';
import { DailyCard } from '@/components/Home/DailyCard';
import { StreakStrip } from '@/components/Home/StreakStrip';
import { Icon } from '@/components/UI/Icon';
import { Logo } from '@/components/UI/Logo';
import { Segmented } from '@/components/UI/Segmented';
import { SettingsButton } from '@/components/UI/SettingsButton';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { LESSONS } from '@/core/academy';
import { formatDuration } from '@/core/format';
import { burrowLevelId, dailyLevelId, dateKey, endlessKey, formatDayLabel, levelCount } from '@/core/levelRegistry';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  MODE_LIST,
  MODES,
  type Mode,
} from '@/core/packs';
import { BURROW_LEVELS } from '@/core/pool/burrows';
import { earnedRewards, REWARDS } from '@/core/rewards';
import { findResume } from '@/core/resume';
import { dailyShareText } from '@/core/share';
import { computeStreak, onTimeIds, recentDays } from '@/core/streak';
import type { Difficulty } from '@/core/types';
import { closestEndless, endlessUnlock } from '@/core/unlock';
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
  const [chosenDifficulty, setChosenDifficulty] = useState<Difficulty | null>(null);

  const today = new Date();
  const solvedIds = Object.keys(progress.completed);
  const streakIds = onTimeIds(progress.completed);
  const streak = computeStreak(streakIds, today);
  const lessonsDone = LESSONS.filter((lesson) => progress.lessonsDone.includes(lesson.id)).length;
  const burrowsDone = BURROW_LEVELS.filter((_, i) => progress.completed[burrowLevelId(i + 1)]).length;
  const resume = findResume(progress);
  const earned = earnedRewards(progress, today).length;
  const endless = closestEndless(progress.completed, mode);
  // Until the player picks one, show a difficulty that is open.
  const difficulty = chosenDifficulty ?? endless.difficulty;
  const shareable = dailyShareText(dateKey(today), progress.completed, streak.current);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Logo />
            <SettingsButton onPress={() => setSettingsOpen(true)} />
          </View>

          {resume ? (
            <ContinueCard
              resume={resume}
              onPress={() =>
                resume.kind === 'endless'
                  ? navigation.openEndless(resume.mode, resume.size, resume.difficulty)
                  : navigation.openLevel(resume.id)
              }
            />
          ) : null}

          {/* Daily challenges + streak */}
          <Section title="Today’s puzzles" aside={
              <Pressable
                onPress={navigation.openCalendar}
                accessibilityRole="button"
                accessibilityLabel="Daily calendar"
                hitSlop={8}
                style={({ pressed }) => [styles.calendar, pressed && styles.pressed]}>
                <Text style={styles.calendarLabel}>{formatDayLabel(dateKey(today))} ›</Text>
              </Pressable>
            }>
            <View style={styles.dailies}>
              {MODE_LIST.map((dailyMode) => {
                const id = dailyLevelId(dailyMode, today);
                return (
                  <DailyCard
                    key={dailyMode}
                    mode={dailyMode}
                    day={dateKey(today)}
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

          <View style={styles.links}>
            <Pressable
              onPress={navigation.openAcademy}
              accessibilityRole="button"
              accessibilityLabel={`Hedgehog Academy, ${lessonsDone} of ${LESSONS.length} lessons done`}
              style={({ pressed }) => [
                styles.link,
                lessonsDone < LESSONS.length && styles.linkOpen,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.linkTitle}>Academy</Text>
              <Text style={styles.linkStatus}>
                {lessonsDone === LESSONS.length ? '✓' : `${lessonsDone}/${LESSONS.length}`}
              </Text>
            </Pressable>
            <Pressable
              onPress={navigation.openBurrows}
              accessibilityRole="button"
              accessibilityLabel={`Burrows trial, ${burrowsDone} of ${BURROW_LEVELS.length} levels solved`}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.linkTitle}>Burrows</Text>
              <Text style={styles.linkStatus}>
                {burrowsDone}/{BURROW_LEVELS.length}
              </Text>
            </Pressable>
          </View>
          <View style={[styles.links, styles.linksBelow]}>
            <Pressable
              onPress={navigation.openAchievements}
              accessibilityRole="button"
              accessibilityLabel={`Achievements, ${earned} of ${REWARDS.length} done`}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.linkTitle} numberOfLines={1} adjustsFontSizeToFit>
                Achievements
              </Text>
            </Pressable>
            <Pressable
              onPress={navigation.openStats}
              accessibilityRole="button"
              accessibilityLabel="Statistics"
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <Text style={styles.linkTitle}>Statistics</Text>
            </Pressable>
          </View>

          <Segmented
            accessibilityLabel="Game mode"
            options={MODE_LIST.map((m) => ({ value: m, label: m === 'classic' ? 'Classic · 1 each' : 'Twins · 2 each' }))}
            value={mode}
            onChange={setMode}
          />

          {/* Level packs */}
          <Section title="Levels">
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

          {/* Endless: one line until something is unlocked */}
          {endless.unlocked ? (
            <Section title="Endless">
              <Segmented
                accessibilityLabel="Endless difficulty"
                options={DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))}
                value={difficulty}
                onChange={setChosenDifficulty}
              />
              <View style={styles.tiles}>
                {MODES[mode].endlessSizes.map((size) => {
                  const { unlocked, solved: towards, needed } = endlessUnlock(progress.completed, mode, size, difficulty);
                  const record = progress.endless[endlessKey(mode, size, difficulty)];
                  const inProgress = !!record?.currentId;
                  const solved = record?.solved ?? 0;
                  const status = unlocked
                    ? `${inProgress ? 'continue' : 'new puzzle'}, ${solved} solved`
                    : `locked, ${towards} of ${needed} levels solved`;
                  return (
                    <Pressable
                      key={size}
                      onPress={() => navigation.openEndless(mode, size, difficulty)}
                      disabled={!unlocked}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !unlocked }}
                      accessibilityLabel={`Endless ${size} by ${size}, ${status}`}
                      style={({ pressed }) => [styles.tile, !unlocked && styles.tileLocked, pressed && styles.pressed]}>
                      <Text style={styles.tileSize}>
                        {size}×{size}
                      </Text>
                      {unlocked ? (
                        <Text style={styles.tileAction}>{inProgress ? 'Continue' : 'New'}</Text>
                      ) : (
                        <Icon name="lock" size={18} color={theme.text} />
                      )}
                      <Text style={styles.tileStats}>
                        {unlocked ? `${solved} solved` : `${towards}/${needed} levels`}
                        {unlocked && record?.bestMs != null ? `\nbest ${formatDuration(record.bestMs)}` : ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Section>
          ) : (
            <View style={styles.locked} accessible>
              <View style={styles.lockedRow}>
                <Icon name="lock" size={18} color={theme.text} />
                <Text style={styles.lockedTitle}>Endless</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Solve {endless.needed} levels of one size and difficulty to open it.
                {endless.solved > 0
                  ? ` Closest: ${endless.size}×${endless.size} ${DIFFICULTY_LABEL[endless.difficulty]}, ${endless.solved}/${endless.needed}.`
                  : ''}
              </Text>
            </View>
          )}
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
  aside,
  children,
}: {
  readonly title: string;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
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
  section: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.sm,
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
  links: {
    flexDirection: 'row',
    gap: 12,
  },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  // The second row of links.
  linksBelow: {
    marginTop: -12,
  },
  linkOpen: {
    borderColor: theme.accent,
  },
  linkStatus: {
    fontSize: 14,
    color: theme.textMuted,
  },
  linkTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  dailies: {
    flexDirection: 'row',
    gap: 12,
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
  tileLocked: {
    opacity: 0.5,
  },
  locked: {
    gap: 2,
    padding: Spacing.md,
    borderRadius: 16,
    backgroundColor: theme.well,
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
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
}));
