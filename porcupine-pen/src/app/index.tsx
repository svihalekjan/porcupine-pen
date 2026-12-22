import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PorcupineIcon } from '@/components/UI/PorcupineIcon';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { formatDuration } from '@/components/UI/Timer';
import { DAILY_SIZE, dailyLevelId, dateKey, ENDLESS_SIZES, formatDayLabel } from '@/core/levelRegistry';
import { LEVELS } from '@/core/levels';
import { Palette, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

const MAX_WIDTH = 480;

export default function HomeScreen() {
  const { progress, updateSettings } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const today = new Date();
  const dailyId = dailyLevelId(today);
  const dailyRecord = progress.completed[dailyId];
  const dailyStarted = progress.games[dailyId]?.board.some((cell) => cell !== 'empty') ?? false;
  const dailyStatus = dailyRecord
    ? `Solved in ${formatDuration(dailyRecord.bestMs)} ✓`
    : dailyStarted
      ? 'In progress'
      : 'A new puzzle every day';

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Pressable
              onPress={() => setSettingsOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              hitSlop={8}
              style={({ pressed }) => [styles.gear, pressed && styles.pressedWell]}>
              <Text style={styles.gearGlyph}>⚙︎</Text>
            </Pressable>
          </View>

          <View style={styles.hero}>
            <PorcupineIcon size={88} />
            <Text style={styles.title} accessibilityRole="header">
              Porcupine Pen
            </Text>
            <Text style={styles.tagline}>Give every porcupine its own space.</Text>
          </View>

          {/* Daily challenge */}
          <Pressable
            onPress={() => navigation.openLevel(dailyId)}
            accessibilityRole="button"
            accessibilityLabel={`Daily challenge, ${formatDayLabel(dateKey(today))}, ${dailyStatus}`}
            style={({ pressed }) => [styles.dailyCard, pressed && styles.pressed]}>
            <View style={styles.dailyText}>
              <Text style={styles.dailyEyebrow}>DAILY CHALLENGE</Text>
              <Text style={styles.dailyTitle}>
                {formatDayLabel(dateKey(today))} · {DAILY_SIZE}×{DAILY_SIZE}
              </Text>
              <Text style={styles.dailyStatus}>{dailyStatus}</Text>
            </View>
            <Text style={styles.dailyArrow}>›</Text>
          </Pressable>

          {/* Endless */}
          <Section title="Endless" subtitle="Fresh puzzles, as many as you like.">
            <View style={styles.tiles}>
              {ENDLESS_SIZES.map((size) => {
                const record = progress.endless[String(size)];
                const inProgress = !!record?.currentId;
                const solved = record?.solved ?? 0;
                return (
                  <Pressable
                    key={size}
                    onPress={() => navigation.openEndless(size)}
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

          {/* Starter levels */}
          <Section title="Starter levels">
            <View style={styles.list}>
              {LEVELS.map((level) => {
                const record = progress.completed[level.id];
                return (
                  <Pressable
                    key={level.id}
                    onPress={() => navigation.openLevel(level.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${level.name}${record ? ', solved' : ''}`}
                    style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                    <Text style={styles.rowTitle}>{level.name}</Text>
                    <Text style={[styles.rowMeta, record && styles.rowMetaDone]}>
                      {record ? `✓ ${formatDuration(record.bestMs)}` : '›'}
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
  children,
}: {
  readonly title: string;
  readonly subtitle?: string;
  readonly children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Palette.background,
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
    justifyContent: 'flex-end',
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
    color: Palette.textMuted,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: -Spacing.md,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.text,
  },
  tagline: {
    fontSize: 16,
    color: Palette.textMuted,
  },
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: 20,
    backgroundColor: Palette.accent,
  },
  dailyText: {
    flex: 1,
    gap: 2,
  },
  dailyEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  dailyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dailyStatus: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  dailyArrow: {
    fontSize: 40,
    color: '#FFFFFF',
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Palette.text,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Palette.textMuted,
  },
  tiles: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  tile: {
    flex: 1,
    minHeight: 112,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: Spacing.sm,
    borderRadius: 16,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.well,
  },
  tileSize: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.text,
  },
  tileAction: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.accent,
  },
  tileStats: {
    fontSize: 12,
    lineHeight: 16,
    color: Palette.textMuted,
    textAlign: 'center',
  },
  list: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.well,
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.well,
  },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.text,
  },
  rowMeta: {
    fontSize: 18,
    color: Palette.textMuted,
  },
  rowMetaDone: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.success,
  },
  pressed: {
    opacity: 0.75,
  },
  pressedWell: {
    backgroundColor: Palette.well,
  },
});
