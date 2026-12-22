import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { ActionBar } from '@/components/Controls/ActionBar';
import { Header } from '@/components/UI/Header';
import { SettingsModal } from '@/components/UI/SettingsModal';
import { WinModal, type WinAction } from '@/components/UI/WinModal';
import { endlessKey, levelInfo } from '@/core/levelRegistry';
import { DIFFICULTY_LABEL, LEVELS_PER_PACK, MODES, packLevelId } from '@/core/packs';
import type { LevelDefinition } from '@/core/types';
import { Spacing, makeStyles } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import type { ActiveHint } from '@/store/gameStore';
import { useProgress } from '@/store/ProgressContext';
import { useGameSession } from '@/store/useGameSession';

const MAX_BOARD = 480;
/** Height needed by everything except the board (header, actions, status, gaps). */
const CHROME_HEIGHT = 300;

const HINT_MESSAGES: Record<ActiveHint['kind'], string> = {
  wrongPorcupine: 'This porcupine is in the wrong spot. Tap it to pick it up.',
  wrongMark: 'A porcupine belongs under this ×.',
  reveal: 'Here’s one porcupine for free.',
};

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
    if (info?.kind === 'pack' && info.number !== undefined) {
      if (info.number < LEVELS_PER_PACK) {
        const next = info.number + 1;
        return {
          primary: {
            label: `Next: level ${next}`,
            onPress: () => navigation.openLevel(packLevelId(mode, info.size, next), { replace: true }),
          },
        };
      }
      return {
        primary: { label: 'Back to levels', onPress: navigation.back },
        note: 'You’ve finished this whole pack!',
      };
    }
    return {
      primary: { label: 'Back to home', onPress: navigation.back },
      note: 'Come back tomorrow for a new daily puzzle.',
    };
  }

  const status = state.hint
    ? HINT_MESSAGES[state.hint.kind]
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
