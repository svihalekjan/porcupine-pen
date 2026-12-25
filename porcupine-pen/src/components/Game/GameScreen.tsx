import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { ActionBar } from '@/components/Controls/ActionBar';
import { Celebration, useCelebrationClock } from '@/components/UI/Celebration';
import { Header } from '@/components/UI/Header';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { WinModal, type WinAction } from '@/components/UI/WinModal';
import { lessonForHint } from '@/core/academy';
import { firstUnsolvedNumber, nextChallenge } from '@/core/challenge';
import type { GroupRef } from '@/core/explain';
import { burrowLevelId, DAILY_DIFFICULTY, dailyDateOf, dailyIdForDay, dateKey, formatDayLabel, endlessKey, levelCount, levelInfo } from '@/core/levelRegistry';
import { DIFFICULTY_LABEL, LEVELS_PER_LIST, MODES, packLevelId } from '@/core/packs';
import { BURROW_LEVELS } from '@/core/pool/burrows';
import { dailyShareText } from '@/core/share';
import { computeStreak, onTimeIds } from '@/core/streak';
import type { LevelDefinition } from '@/core/types';
import { endlessUnlock, isLevelUnlocked, LEVELS_TO_UNLOCK_ENDLESS } from '@/core/unlock';
import { Spacing, makeStyles } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { shareText } from '@/services/share';
import { useProgress } from '@/store/ProgressContext';
import { useGameSession } from '@/store/useGameSession';

import { applyLabel, hintMessage, techniqueName } from './hintText';

const MAX_BOARD = 480;
const NO_CELLS: readonly number[] = [];
const NO_GROUPS: readonly GroupRef[] = [];
/** Height needed by everything except the board (header, actions, status, gaps). */
const CHROME_HEIGHT = 300;


export function GameScreen({ level }: { readonly level: LevelDefinition }) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const contentWidth = Math.min(width - Spacing.md * 2, MAX_BOARD);
  // Fit the board to the screen width, but leave room for the controls on short phones.
  const boardSize = Math.min(contentWidth, height - insets.top - insets.bottom - CHROME_HEIGHT);

  const session = useGameSession(level);
  const { state, puzzle, conflicts, autoMarks, porcupineCount, settings, actions } = session;
  const { progress, news } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const clock = useCelebrationClock(settings.celebration, session.celebrating);

  const info = levelInfo(level.id);
  const mode = info?.mode ?? 'classic';
  const day = dailyDateOf(level.id);
  const rule =
    info?.kind === 'burrows' ? `${MODES[mode].rule} Two parts joined by a tunnel are one garden.` : MODES[mode].rule;

  function shareDaily() {
    if (!day) return;
    const streak = computeStreak(onTimeIds(progress.completed), new Date());
    const late = progress.completed[level.id]?.late;
    const text = dailyShareText(day, progress.completed, late ? 0 : streak.current);
    if (text) shareText(text);
  }

  const rewards = news?.from === level.id ? news.rewards : [];

  const { primary, note } = winOptions();

  // The step up offered on the win card.
  const challenge = info && info.kind !== 'burrows'
    ? nextChallenge({
        mode,
        size: info.size,
        difficulty: info.difficulty ?? info.endlessDifficulty ?? DAILY_DIFFICULTY,
      })
    : null;

  function winOptions(): { primary: WinAction | null; note?: string } {
    if (info?.kind === 'endless') {
      const { size } = info;
      const difficulty = info.endlessDifficulty ?? 'medium';
      const solved = progress.endless[endlessKey(mode, size, difficulty)]?.solved ?? 0;
      return {
        primary: {
          label: `New ${size}×${size} puzzle`,
          onPress: () => navigation.newEndless(mode, size, difficulty, { replace: true }),
        },
        note: `${solved} ${DIFFICULTY_LABEL[difficulty].toLowerCase()} ${size}×${size} ${solved === 1 ? 'puzzle' : 'puzzles'} solved`,
      };
    }
    if (info?.kind === 'pack' && info.number !== undefined && info.difficulty) {
      const { size, difficulty, number } = info;
      const count = levelCount(mode, size, difficulty);
      const opensEndless =
        number === LEVELS_TO_UNLOCK_ENDLESS &&
        MODES[mode].endlessSizes.includes(size) &&
        endlessUnlock(progress.completed, mode, size, difficulty).unlocked;
      // Levels open in order; after replaying one past a gap, go to the gap.
      const next = isLevelUnlocked(progress.completed, mode, size, difficulty, number + 1)
        ? number + 1
        : firstUnsolvedNumber({ mode, size, difficulty }, progress.completed);
      if (next !== null && number < count) {
        return {
          primary: {
            label: `Next: level ${next}`,
            onPress: () => navigation.openLevel(packLevelId(mode, size, difficulty, next), { replace: true }),
          },
          note: opensEndless
            ? `Endless ${DIFFICULTY_LABEL[difficulty]} ${size}×${size} is now open on the home screen!`
            : undefined,
        };
      }
      return {
        primary: { label: 'Back to levels', onPress: navigation.back },
        note:
          count < LEVELS_PER_LIST
            ? `That was the last ${DIFFICULTY_LABEL[difficulty].toLowerCase()} level for now. More are coming in an update!`
            : `That was the last ${DIFFICULTY_LABEL[difficulty].toLowerCase()} level. Impressive!`,
      };
    }
    if (info?.kind === 'burrows' && info.number !== undefined) {
      const { number } = info;
      const all = BURROW_LEVELS.map((_, i) => i + 1);
      // The next open one after this, else the first one skipped.
      const open = all.filter((n) => n !== number && !progress.completed[burrowLevelId(n)]);
      const next = open.find((n) => n > number) ?? open[0];
      if (next === undefined) {
        return {
          primary: { label: 'Back to Burrows', onPress: navigation.back },
          note: 'That was the whole trial. Did you like the tunnels?',
        };
      }
      return {
        primary: {
          label: `Next: level ${next}`,
          onPress: () => navigation.openLevel(burrowLevelId(next), { replace: true }),
        },
      };
    }
    // Daily: offer the same day's other puzzle if it's still open.
    const otherId = day && dailyIdForDay(mode === 'classic' ? 'twins' : 'classic', day);
    if (otherId && !progress.completed[otherId]) {
      return {
        primary: {
          label: mode === 'classic' ? 'Play Daily Twins' : 'Play Daily Classic',
          onPress: () => navigation.openLevel(otherId, { replace: true }),
        },
      };
    }
    return {
      primary: null,
      note:
        day && day < dateKey(new Date())
          ? `Both puzzles of ${formatDayLabel(day)} are done!`
          : 'Both dailies done! Come back tomorrow for new ones.',
    };
  }

  /** Closes the win card before moving to another screen. */
  function leaving({ label, onPress }: WinAction): WinAction {
    return {
      label,
      onPress: () => {
        actions.dismissWin();
        onPress();
      },
    };
  }

  const hintLesson = state.hint && lessonForHint(state.hint.explanation);
  const technique = state.hint && techniqueName(state.hint.explanation);
  const status = state.hint
    ? `${hintMessage(state.hint.explanation, puzzle.quota)} ${applyLabel(state.hint.explanation)}`
    : state.solved
      ? 'Solved! Clear the board to play it again.'
      : rule;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.content, { width: contentWidth }]}>
        <Header
          levelName={level.name}
          difficulty={level.difficulty ? DIFFICULTY_LABEL[level.difficulty] : null}
          placed={porcupineCount}
          total={puzzle.size * puzzle.quota}
          elapsedMs={state.elapsedMs}
          resumedAt={state.resumedAt}
          onBack={navigation.back}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <Grid
          puzzle={puzzle}
          board={state.board}
          conflicts={conflicts}
          autoMarks={autoMarks}
          hintFocus={state.hint?.focus ?? NO_GROUPS}
          hintTargets={state.hint?.targets ?? NO_CELLS}
          completePens={session.completePens}
          penPatterns={settings.penPatterns}
          celebrating={session.celebrating}
          mood={state.solved ? 'happy' : session.dozing ? 'asleep' : 'calm'}
          boardSize={boardSize}
          onTap={actions.tap}
          onAccessibilityTap={actions.cycle}
          onDragMark={actions.dragMark}
        />

        <ActionBar
          canUndo={state.past.length > 0}
          canRedo={state.future.length > 0}
          canClear={state.board.some((cell) => cell !== 'empty')}
          canHint={!state.solved}
          autoX={settings.autoX}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onClear={actions.reset}
          onHint={actions.hint}
          onToggleAutoX={() => actions.updateSettings({ autoX: !settings.autoX })}
        />

        {hintLesson ? (
          <Pressable
            onPress={() => {
              actions.pause();
              navigation.openLessonFromHint(hintLesson);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${technique}: learn this trick`}
            hitSlop={6}
            style={({ pressed }) => [styles.learn, pressed && styles.pressed]}>
            <Text style={styles.learnLabel}>{technique}: learn this trick ›</Text>
          </Pressable>
        ) : null}
        {/* Scrolls when a long hint doesn't fit a small phone. */}
        <ScrollView style={styles.statusArea}>
          <Text
            style={[styles.status, state.hint && styles.statusHint, state.solved && styles.statusSolved]}
            accessibilityLiveRegion="polite">
            {status}
          </Text>
        </ScrollView>
      </View>

      <Celebration id={settings.celebration} clock={clock} />
      <WinModal
        visible={session.showWin}
        levelName={level.name}
        timeMs={state.elapsedMs}
        bestMs={session.bestMs}
        primary={primary && leaving(primary)}
        challenge={
          // A new reward takes its place, so the card still fits small phones.
          challenge && rewards.length === 0
            ? leaving({
                label: `${DIFFICULTY_LABEL[challenge.difficulty]} ${challenge.size}×${challenge.size}`,
                onPress: () => navigation.openChallenge(challenge, info?.kind === 'endless'),
              })
            : null
        }
        rewards={rewards}
        celebration={<Celebration id={settings.celebration} clock={clock} />}
        onShare={day ? shareDaily : null}
        onMenu={leaving({ label: '', onPress: navigation.home }).onPress}
        note={note}
        onClose={actions.dismissWin}
      />
      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        onChange={actions.updateSettings}
        onClose={() => setSettingsOpen(false)}
        rule={rule}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  statusArea: {
    alignSelf: 'stretch',
    flexGrow: 0,
    flexShrink: 1,
  },
  status: {
    fontSize: 15,
    lineHeight: 21,
    color: theme.textMuted,
    textAlign: 'center',
  },
  statusHint: {
    color: theme.hintText,
    fontWeight: '600',
  },
  learn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: 18,
    backgroundColor: theme.well,
  },
  learnLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.text,
  },
  pressed: {
    opacity: 0.6,
  },
  statusSolved: {
    color: theme.success,
    fontWeight: '700',
  },
}));
