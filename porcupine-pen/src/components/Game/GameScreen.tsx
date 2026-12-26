import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { ActionBar } from '@/components/Controls/ActionBar';
import { Celebration, useCelebrationClock } from '@/components/UI/Celebration';
import { Header } from '@/components/UI/Header';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { WinCard } from '@/components/UI/WinCard';
import { lessonForHint } from '@/core/academy';
import { afterWin, type NextStep } from '@/core/afterWin';
import { nextChallenge } from '@/core/challenge';
import type { GroupRef } from '@/core/explain';
import { dailyDateOf, levelInfo, sundayDateOf } from '@/core/levelRegistry';
import { DIFFICULTY_LABEL, MODES } from '@/core/packs';
import { suggestedTrick } from '@/core/practice';
import { hasMoves } from '@/core/puzzle';
import { dailyShareText } from '@/core/share';
import { describeMarks, describeMove } from '@/core/speech';
import { computeStreak, onTimeIds } from '@/core/streak';
import type { LevelDefinition } from '@/core/types';
import { Screen } from '@/components/UI/Screen';
import { Spacing, makeStyles } from '@/constants/theme';
import { useBoardZoom } from '@/hooks/useBoardZoom';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { announce, useAnnouncement, useScreenReader } from '@/hooks/useScreenReader';
import { useToday } from '@/hooks/useToday';
import { shareText } from '@/services/share';
import { useProgress } from '@/store/ProgressContext';
import { useGameSession } from '@/store/useGameSession';

import { applyLabel, hintMessage, techniqueName } from './hintText';

const MAX_BOARD = 480;
/** From this size on, squares are small enough to mention zooming. */
const ZOOM_TIP_SIZE = 9;
/** Shown instead of the zoom tip while a screen reader is on. */
const READER_TIP =
  'Activate a square for ×, again for a loner, and again to empty it. Its actions menu places a loner at once, or reads the turf, row or column.';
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
  const today = useToday();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const clock = useCelebrationClock(settings.celebration, session.celebrating);

  const zoom = useBoardZoom(session.finishing);
  const { reset: showWholeBoard } = zoom;
  // The win animation runs across the whole board.
  useEffect(() => {
    if (state.solved) showWholeBoard();
  }, [state.solved, showWholeBoard]);

  // Screen readers: say what a move, undo or hint changed. The win card speaks for itself.
  const spokenBoard = useRef(state.board);
  useEffect(() => {
    const change = describeMove(puzzle, spokenBoard.current, state.board);
    spokenBoard.current = state.board;
    if (change && !state.solved) announce(change);
  }, [puzzle, state.board, state.solved]);
  const screenReader = useScreenReader();

  function hint() {
    // The first tap points at places anywhere on the board; the second makes the move.
    if (!state.hint) showWholeBoard();
    actions.hint();
  }

  const info = levelInfo(level.id);
  const mode = info?.mode ?? 'classic';
  const day = dailyDateOf(level.id) ?? sundayDateOf(level.id);
  const { rule } = MODES[mode];

  function shareDaily() {
    if (!day) return;
    const streak = computeStreak(onTimeIds(progress.completed), today);
    const late = progress.completed[level.id]?.late;
    const text = dailyShareText(day, progress.completed, late ? 0 : streak.current, settings.relaxed);
    if (text) shareText(text);
  }

  const rewards = news?.from === level.id ? news.rewards : [];

  // What the win card offers: the next puzzle, and a step up.
  const { next, note } = info ? afterWin(level.id, info, progress, today) : { next: null };
  const challenge = info ? nextChallenge(info) : null;

  function goOn(step: NextStep) {
    if (step.kind === 'level') navigation.openLevel(step.id, { replace: true });
    else if (step.kind === 'back') navigation.back();
    else if (info) navigation.newEndless(info.mode, info.size, info.difficulty, { replace: true });
  }

  const hintLesson = state.hint && lessonForHint(state.hint.explanation);
  // Once the lesson is done and the trick still needs hints, practice helps more.
  const practise = hintLesson !== null && progress.lessonsDone.includes(hintLesson) && suggestedTrick(progress.tricks) === hintLesson;
  const pill = practise ? 'practise this trick' : 'learn this trick';
  const technique = state.hint && techniqueName(state.hint.explanation);
  const message = state.hint && hintMessage(state.hint.explanation, puzzle.quota);
  const apply = state.hint && applyLabel(state.hint.explanation);
  const spokenHint = state.hint && `${message} ${describeMarks(puzzle, state.hint.focus, state.hint.targets)} ${apply}`;
  useAnnouncement(spokenHint);
  const status = state.hint
    ? `${message} ${apply}`
    : state.solved
      ? 'Solved! Clear the board to play it again.'
      : zoom.zoomed
        ? 'Drag with two fingers to move the board.'
        : screenReader
          ? `${rule} ${READER_TIP}`
          : puzzle.size >= ZOOM_TIP_SIZE
            ? `${rule} Pinch to zoom in.`
            : rule;

  return (
    <Screen style={styles.screen}>
      <View
        style={[styles.content, { width: contentWidth }]}
        // Screen readers stay in the win card while it covers the screen.
        aria-hidden={session.win === 'open'}>
        <Header
          levelName={level.name}
          difficulty={level.difficulty ? DIFFICULTY_LABEL[level.difficulty] : null}
          placed={porcupineCount}
          total={puzzle.size * puzzle.quota}
          relaxed={settings.relaxed}
          elapsedMs={state.elapsedMs}
          resumedAt={state.resumedAt}
          locked={session.finishing}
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
          boldLines={settings.boldLines}
          celebrating={session.celebrating}
          mood={state.solved ? 'happy' : session.dozing ? 'asleep' : 'calm'}
          boardSize={boardSize}
          zoom={zoom}
          onTap={actions.tap}
          onAccessibilityTap={actions.cycle}
          onPlace={actions.place}
          onToggleMark={actions.toggleMark}
          onDragMark={actions.dragMark}
        />

        <ActionBar
          locked={session.finishing}
          canUndo={state.past.length > 0}
          canRedo={state.future.length > 0}
          canClear={hasMoves(state.board)}
          canHint={!state.solved}
          autoX={settings.autoX}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onClear={actions.reset}
          onHint={hint}
          onToggleAutoX={() => actions.updateSettings({ autoX: !settings.autoX })}
        />

        {hintLesson ? (
          <Pressable
            onPress={() => {
              actions.pause();
              if (practise) navigation.openPractice(hintLesson, { fromHint: true });
              else navigation.openLessonFromHint(hintLesson);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${technique}: ${pill}`}
            hitSlop={6}
            style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
            <Text style={styles.pillLabel}>{technique}: {pill} ›</Text>
          </Pressable>
        ) : null}
        {zoom.zoomed ? (
          <Pressable
            onPress={showWholeBoard}
            accessibilityRole="button"
            hitSlop={6}
            style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
            <Text style={styles.pillLabel}>Show whole board</Text>
          </Pressable>
        ) : null}
        {/* Scrolls when a long hint doesn't fit a small phone. */}
        <ScrollView style={styles.statusArea}>
          <Text
            style={[styles.status, state.hint && styles.statusHint, state.solved && styles.statusSolved]}
            accessibilityLabel={spokenHint ?? undefined}>
            {status}
          </Text>
        </ScrollView>
      </View>

      {session.win ? (
        <WinCard
          docked={session.win === 'docked'}
          levelName={level.name}
          timeMs={state.elapsedMs}
          bestMs={session.bestMs}
          relaxed={settings.relaxed}
          primary={next && { label: next.label, onPress: () => goOn(next) }}
          challenge={
            // A new reward takes its place, so the card still fits small phones.
            challenge && rewards.length === 0
              ? {
                  label: `${challenge.mode === mode ? '' : `${MODES[challenge.mode].label} · `}${DIFFICULTY_LABEL[challenge.difficulty]} ${challenge.size}×${challenge.size}`,
                  onPress: () => navigation.openChallenge(challenge, info?.kind === 'endless'),
                }
              : null
          }
          rewards={rewards}
          onShare={day ? shareDaily : null}
          onMenu={navigation.home}
          note={note}
          onDock={actions.dockWin}
          onOpen={actions.openWin}
        />
      ) : null}
      {/* In front of the card, which fills most of a small phone. Touches pass through. */}
      <Celebration id={settings.celebration} clock={clock} />
      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        onChange={actions.updateSettings}
        onClose={() => setSettingsOpen(false)}
        rule={rule}
      />
    </Screen>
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
  pill: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: 18,
    backgroundColor: theme.well,
  },
  pillLabel: {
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
