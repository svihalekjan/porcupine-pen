import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { ActionBar } from '@/components/Controls/ActionBar';
import { Header } from '@/components/UI/Header';
import { LevelPicker } from '@/components/UI/LevelPicker';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { WinModal } from '@/components/UI/WinModal';
import { LEVELS } from '@/core/levels';
import { Palette, Spacing } from '@/constants/theme';
import type { ActiveHint } from '@/store/gameStore';
import { useGameSession } from '@/store/useGameSession';

const MAX_BOARD = 480;
/** Height needed by everything except the board (header, picker, actions, status, gaps). */
const CHROME_HEIGHT = 360;

const HINT_MESSAGES: Record<ActiveHint['kind'], string> = {
  wrongPorcupine: 'This porcupine is in the wrong spot. Tap it to pick it up.',
  wrongMark: 'A porcupine belongs under this ×.',
  reveal: 'Here’s one porcupine for free.',
};

export default function GameScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const contentWidth = Math.min(width - Spacing.md * 2, MAX_BOARD);
  // Fit the board to the screen width, but leave room for the controls on short phones.
  const boardSize = Math.min(contentWidth, height - insets.top - insets.bottom - CHROME_HEIGHT);

  const session = useGameSession();
  const { ready, state, puzzle, conflicts, autoMarks, porcupineCount, settings, completed, actions } =
    session;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const completedIds = useMemo(() => new Set(Object.keys(completed)), [completed]);

  if (!ready) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <ActivityIndicator color={Palette.accent} accessibilityLabel="Loading your progress" />
      </SafeAreaView>
    );
  }

  const status = state.hint
    ? HINT_MESSAGES[state.hint.kind]
    : state.solved
      ? 'Solved! Clear the board to play it again.'
      : 'One porcupine in every row, column and pen. They can’t touch, not even diagonally.';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.content, { width: contentWidth }]}>
        <Header
          levelName={state.level.name}
          placed={porcupineCount}
          total={puzzle.size}
          elapsedMs={state.elapsedMs}
          resumedAt={state.resumedAt}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <LevelPicker
          levels={LEVELS}
          currentId={state.level.id}
          completedIds={completedIds}
          onSelect={actions.selectLevel}
        />

        <Grid
          puzzle={puzzle}
          board={state.board}
          conflicts={conflicts}
          autoMarks={autoMarks}
          hintCell={state.hint?.cell ?? null}
          boardSize={boardSize}
          onTap={actions.tap}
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

        <Text
          style={[styles.status, state.hint && styles.statusHint, state.solved && styles.statusSolved]}
          accessibilityLiveRegion="polite">
          {status}
        </Text>
      </View>

      <WinModal
        visible={session.showWin}
        levelName={state.level.name}
        timeMs={state.elapsedMs}
        bestMs={completed[state.level.id]?.bestMs ?? null}
        nextLevelName={session.nextLevel?.name ?? null}
        onNext={() => {
          actions.dismissWin();
          if (session.nextLevel) actions.selectLevel(session.nextLevel);
        }}
        onClose={actions.dismissWin}
      />
      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        onChange={actions.updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Palette.background,
  },
  center: {
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  status: {
    fontSize: 15,
    lineHeight: 21,
    color: Palette.textMuted,
    textAlign: 'center',
  },
  statusHint: {
    color: '#8A6400',
    fontWeight: '600',
  },
  statusSolved: {
    color: Palette.success,
    fontWeight: '700',
  },
});
