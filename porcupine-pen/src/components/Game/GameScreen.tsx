import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { ActionBar } from '@/components/Controls/ActionBar';
import { Header } from '@/components/UI/Header';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { WinModal, type WinAction } from '@/components/UI/WinModal';
import { endlessKey, levelCount, levelInfo } from '@/core/levelRegistry';
import { DIFFICULTY_LABEL, LEVELS_PER_LIST, MODES, packLevelId } from '@/core/packs';
import type { LevelDefinition } from '@/core/types';
import { Spacing, makeStyles } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';
import { useGameSession } from '@/store/useGameSession';

import { applyLabel, hintMessage } from './hintText';

const MAX_BOARD = 480;
const NO_CELLS: readonly number[] = [];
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
  const { progress } = useProgress();
  const navigation = useLevelNavigation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const info = levelInfo(level.id);
  const mode = info?.mode ?? 'classic';
  const { primary, note } = winOptions();

  function winOptions(): { primary: WinAction; note?: string } {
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
      if (number < count) {
        const next = number + 1;
        return {
          primary: {
            label: `Next: level ${next}`,
            onPress: () => navigation.openLevel(packLevelId(mode, size, difficulty, next), { replace: true }),
          },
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
    return {
      primary: { label: 'Back to home', onPress: navigation.back },
      note: 'Come back tomorrow for a new daily puzzle.',
    };
  }

  const status = state.hint
    ? `${hintMessage(state.hint.explanation, puzzle.quota)} ${applyLabel(state.hint.explanation)}`
    : state.solved
      ? 'Solved! Clear the board to play it again.'
      : MODES[mode].rule;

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
          hintFocus={state.hint?.focus ?? NO_CELLS}
          hintTargets={state.hint?.targets ?? NO_CELLS}
          completePens={session.completePens}
          penPatterns={settings.penPatterns}
          celebrating={session.celebrating}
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

        <Text
          style={[styles.status, state.hint && styles.statusHint, state.solved && styles.statusSolved]}
          accessibilityLiveRegion="polite">
          {status}
        </Text>
      </View>

      <WinModal
        visible={session.showWin}
        levelName={level.name}
        timeMs={state.elapsedMs}
        bestMs={session.bestMs}
        primary={{
          label: primary.label,
          onPress: () => {
            actions.dismissWin();
            primary.onPress();
          },
        }}
        note={note}
        onClose={actions.dismissWin}
      />
      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        onChange={actions.updateSettings}
        onClose={() => setSettingsOpen(false)}
        rule={MODES[mode].rule}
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
  statusSolved: {
    color: theme.success,
    fontWeight: '700',
  },
}));
