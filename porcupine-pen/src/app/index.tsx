import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PorcupineIcon } from '@/components/UI/PorcupineIcon';
import { Segmented } from '@/components/UI/Segmented';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { formatDuration } from '@/components/UI/Timer';
import { DAILY, dailyLevelId, dateKey, endlessKey, formatDayLabel, levelCount } from '@/core/levelRegistry';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  LEVELS_PER_LIST,
  MODE_LIST,
  MODES,
  type Mode,
} from '@/core/packs';
import { computeStreak } from '@/core/streak';
import type { Difficulty } from '@/core/types';
import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

const MAX_WIDTH = 520;

export default function HomeScreen() {
  const styles = useStyles();
  const { progress, updateSettings } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('classic');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  const today = new Date();
  const streak = computeStreak(Object.keys(progress.completed), today);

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
          <Section
            title="Daily"
            aside={
              <Text
                style={[styles.streak, streak.current > 0 && styles.streakActive]}
                accessibilityLabel={`Streak ${streak.current} days, best ${streak.best}`}>
                🔥 {streak.current} {streak.current === 1 ? 'day' : 'days'}
                {streak.best > 0 ? `  ·  best ${streak.best}` : ''}
              </Text>
            }>
            {MODE_LIST.map((dailyMode) => {
              const id = dailyLevelId(dailyMode, today);
              const record = progress.completed[id];
              const started = progress.games[id]?.board.some((c) => c !== 'empty') ?? false;
              const { size } = DAILY[dailyMode];
              const status = record
                ? `Solved in ${formatDuration(record.bestMs)} ✓`
                : started
                  ? 'In progress'
                  : 'Ready to play';
              return (
                <Pressable
                  key={dailyMode}
                  onPress={() => navigation.openLevel(id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Daily ${MODES[dailyMode].label}, ${status}`}
                  style={({ pressed }) => [
                    styles.dailyCard,
                    dailyMode === 'twins' && styles.dailyCardAlt,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.dailyText}>
                    <Text style={styles.dailyEyebrow}>
                      {dailyMode === 'classic' ? 'DAILY' : 'DAILY TWINS'} · {formatDayLabel(dateKey(today)).toUpperCase()}
                    </Text>
                    <Text style={styles.dailyTitle}>
                      {MODES[dailyMode].label} {size}×{size}
                    </Text>
                    <Text style={styles.dailyStatus}>{status}</Text>
                  </View>
                  <Text style={styles.dailyArrow}>{record ? '✓' : '›'}</Text>
                </Pressable>
              );
            })}
            {!streak.solvedToday && streak.current > 0 ? (
              <Text style={styles.hintText}>Solve either daily puzzle today to keep your streak.</Text>
            ) : null}
          </Section>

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
              {MODES[mode].packSizes.map((size) => {
                const prefix = `${mode}-${size}-`;
                const solved = Object.keys(progress.completed).filter(
                  (id) => id.startsWith(prefix) && /^(easy|medium|hard)-\d+$/.test(id.slice(prefix.length)),
                ).length;
                const total = DIFFICULTIES.reduce((sum, d) => sum + levelCount(mode, size, d), 0);
                return (
                  <Pressable
                    key={size}
                    onPress={() => navigation.openPack(mode, size)}
                    accessibilityRole="button"
                    accessibilityLabel={`${MODES[mode].label} ${size} by ${size} levels, ${solved} of ${total} solved`}
                    style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
                    <Text style={styles.tileSize}>
                      {size}×{size}
                    </Text>
                    <Text style={styles.tileStats}>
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
    fontSize: 26,
    fontWeight: '800',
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
  streak: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.textMuted,
  },
  streakActive: {
    color: theme.accent,
  },
  hintText: {
    fontSize: 13,
    color: theme.textMuted,
  },
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: 20,
    backgroundColor: theme.accent,
  },
  dailyCardAlt: {
    opacity: 0.88,
  },
  dailyText: {
    flex: 1,
    gap: 2,
  },
  dailyEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: theme.onAccent,
    opacity: 0.8,
  },
  dailyTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: theme.onAccent,
  },
  dailyStatus: {
    fontSize: 15,
    color: theme.onAccent,
    opacity: 0.9,
  },
  dailyArrow: {
    fontSize: 32,
    color: theme.onAccent,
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
    borderRadius: 16,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  tileSize: {
    fontSize: 21,
    fontWeight: '800',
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
    height: 4,
    marginTop: 4,
    marginHorizontal: Spacing.sm,
    borderRadius: 2,
    backgroundColor: theme.well,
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
