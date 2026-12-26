import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ContinueCard } from '@/components/Home/ContinueCard';
import { DailyCard } from '@/components/Home/DailyCard';
import { EndlessSection } from '@/components/Home/EndlessSection';
import { LevelTiles } from '@/components/Home/LevelTiles';
import { LinkCard } from '@/components/Home/LinkCard';
import { Section } from '@/components/Home/Section';
import { StreakStrip } from '@/components/Home/StreakStrip';
import { Logo } from '@/components/UI/Logo';
import { Segmented } from '@/components/UI/Segmented';
import { SettingsButton } from '@/components/UI/SettingsButton';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { LESSONS } from '@/core/academy';
import { dailyLevelId, dateKey, formatDayLabel } from '@/core/levelRegistry';
import { DAILY_MODES, MODE_LIST, MODES, type Mode } from '@/core/packs';
import { hasMoves } from '@/core/puzzle';
import { earnedRewards, REWARDS } from '@/core/rewards';
import { findResume } from '@/core/resume';
import { dailyShareText } from '@/core/share';
import { computeStreak, onTimeIds, recentDays } from '@/core/streak';
import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useToday } from '@/hooks/useToday';
import { shareText } from '@/services/share';
import { useProgress } from '@/store/ProgressContext';

const MAX_WIDTH = 520;
const MODE_NOTE: Readonly<Record<Mode, string>> = { classic: '1 each', twins: '2 each', burrows: '2 parts' };

export default function HomeScreen() {
  const styles = useStyles();
  const { progress, updateSettings } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('classic');

  const today = useToday();
  const streakIds = onTimeIds(progress.completed);
  const streak = computeStreak(streakIds, today);
  const lessonsDone = LESSONS.filter((lesson) => progress.lessonsDone.includes(lesson.id)).length;
  const resume = findResume(progress);
  const earned = earnedRewards(progress, today).length;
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
          <Section
            title="Today’s puzzles"
            aside={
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
              {DAILY_MODES.map((dailyMode) => {
                const id = dailyLevelId(dailyMode, today);
                return (
                  <DailyCard
                    key={dailyMode}
                    mode={dailyMode}
                    day={dateKey(today)}
                    bestMs={progress.completed[id]?.bestMs ?? null}
                    started={hasMoves(progress.games[id]?.board ?? [])}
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
            <LinkCard
              title="Street School"
              status={lessonsDone === LESSONS.length ? '✓' : `${lessonsDone}/${LESSONS.length}`}
              label={`Street School, ${lessonsDone} of ${LESSONS.length} lessons done`}
              highlighted={lessonsDone < LESSONS.length}
              onPress={navigation.openAcademy}
            />
          </View>
          <View style={[styles.links, styles.linksBelow]}>
            <LinkCard
              title="Achievements"
              label={`Achievements, ${earned} of ${REWARDS.length} done`}
              onPress={navigation.openAchievements}
            />
            <LinkCard title="Statistics" onPress={navigation.openStats} />
          </View>

          <Segmented
            accessibilityLabel="Game mode"
            options={MODE_LIST.map((m) => ({ value: m, label: `${MODES[m].label}\n${MODE_NOTE[m]}` }))}
            value={mode}
            onChange={setMode}
          />

          {/* Level packs */}
          <Section title="Levels">
            <LevelTiles mode={mode} />
          </Section>

          <EndlessSection mode={mode} />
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
  // The second row of links.
  linksBelow: {
    marginTop: -12,
  },
  dailies: {
    flexDirection: 'row',
    gap: 12,
  },
  pressed: {
    opacity: 0.75,
  },
}));
