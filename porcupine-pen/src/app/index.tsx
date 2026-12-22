import { useCallback } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { Header } from '@/components/UI/Header';
import { LevelPicker } from '@/components/UI/LevelPicker';
import { LEVELS } from '@/core/levels';
import type { CellIndex, LevelDefinition } from '@/core/types';
import { Palette, Spacing } from '@/constants/theme';
import { useGame } from '@/store/gameStore';

const MAX_BOARD = 480;

export default function GameScreen() {
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - Spacing.md * 2, MAX_BOARD);
  const { state, puzzle, conflicts, solved, porcupineCount, dispatch } = useGame(LEVELS[0]);

  const onTap = useCallback((cell: CellIndex) => dispatch({ type: 'tap', cell }), [dispatch]);
  const onDragMark = useCallback(
    (cells: CellIndex[], strokeId: number) => dispatch({ type: 'markCells', cells, strokeId }),
    [dispatch],
  );
  const onSelectLevel = useCallback(
    (level: LevelDefinition) => dispatch({ type: 'loadLevel', level }),
    [dispatch],
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={[styles.content, { width: boardSize }]}>
        <Header levelName={state.level.name} placed={porcupineCount} total={puzzle.size} />
        <LevelPicker levels={LEVELS} currentId={state.level.id} onSelect={onSelectLevel} />

        <Grid
          puzzle={puzzle}
          board={state.board}
          conflicts={conflicts}
          boardSize={boardSize}
          onTap={onTap}
          onDragMark={onDragMark}
        />

        {solved ? (
          <Text style={[styles.status, styles.solved]} accessibilityLiveRegion="polite">
            Every porcupine has its own space. Solved! 🎉
          </Text>
        ) : (
          <Text style={styles.status}>
            One porcupine in every row, column and pen. They can’t touch, not even diagonally.
            {'\n'}Tap: × → 🦔 → empty · Drag to mark ×
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Palette.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
  },
  status: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.textMuted,
    textAlign: 'center',
  },
  solved: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.success,
  },
});
