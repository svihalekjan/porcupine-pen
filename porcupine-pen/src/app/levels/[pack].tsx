import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/UI/Icon';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { Segmented } from '@/components/UI/Segmented';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  LEVELS_PER_LIST,
  MODES,
  packLevelId,
  packTitle,
  type Mode,
} from '@/core/packs';
import { firstUnsolvedNumber } from '@/core/challenge';
import { levelCount } from '@/core/levelRegistry';
import { POOL } from '@/core/pool';
import { hasMoves } from '@/core/puzzle';
import type { Difficulty } from '@/core/types';
import { solvedCount } from '@/core/unlock';
import { Screen } from '@/components/UI/Screen';
import { Shade } from '@/components/UI/Shade';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

const PACK_PATTERN = /^(classic|twins|burrows)-(\d{1,2})$/;
const COLUMNS = 5;

/**
 * /levels/<mode>-<size>: the bundled levels for one board size, with a tab per
 * difficulty. The grid (up to 1000 tiles) is virtualized (FlatList), so only the
 * visible rows are rendered.
 */
export default function PackScreen() {
  const { pack } = useLocalSearchParams<{ pack: string }>();
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress } = useProgress();
  const { width } = useWindowDimensions();
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');

  const match = PACK_PATTERN.exec(pack);
  const mode = match?.[1] as Mode | undefined;
  const size = Number(match?.[2]);

  if (!mode || !POOL[pack]) {
    return (
      <Screen style={styles.screen}>
        <ScreenHeader title="No levels here" onBack={navigation.back} />
      </Screen>
    );
  }

  const count = levelCount(mode, size, difficulty);
  const numbers = Array.from({ length: count }, (_, i) => i + 1);
  const idOf = (n: number) => packLevelId(mode, size, difficulty, n);
  const firstUnsolved = firstUnsolvedNumber({ mode, size, difficulty }, progress.completed);
  const tileSize = (Math.min(width, 520) - Spacing.md * 2 - Spacing.sm * (COLUMNS - 1)) / COLUMNS;
  const rowHeight = tileSize + Spacing.sm;

  return (
    <Screen style={styles.screen}>
      <ScreenHeader
        title={packTitle(mode, size)}
        subtitle={
          mode === 'burrows'
            ? 'Parts joined by an underpass are one turf'
            : `${MODES[mode].quota === 2 ? 'Two' : 'One'} per row, column and turf`
        }
        onBack={navigation.back}
      />

      <View style={styles.controls}>
        <Segmented
          accessibilityLabel="Difficulty"
          options={DIFFICULTIES.map((d) => ({
            value: d,
            label: `${DIFFICULTY_LABEL[d]}\n${solvedCount(progress.completed, mode, size, d)}/${levelCount(mode, size, d)}`,
          }))}
          value={difficulty}
          onChange={setDifficulty}
        />
        {firstUnsolved !== null ? (
          <Pressable
            onPress={() => navigation.openLevel(idOf(firstUnsolved))}
            accessibilityRole="button"
            style={({ pressed }) => [styles.continue, pressed && styles.pressed]}>
            <Shade radius={14} lit />
            <Text style={styles.continueLabel}>
              {firstUnsolved === 1 ? 'Start' : 'Continue'} · level {firstUnsolved}
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.subtitle}>Every {DIFFICULTY_LABEL[difficulty].toLowerCase()} level solved!</Text>
        )}
        <Text style={styles.subtitle}>Solve a level to open the next one.</Text>
        {count < LEVELS_PER_LIST ? (
          <Text style={styles.subtitle}>
            {count} levels so far. More are coming in an update.
          </Text>
        ) : null}
      </View>

      <FlatList
        key={difficulty}
        data={numbers}
        keyExtractor={(n) => String(n)}
        numColumns={COLUMNS}
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.row}
        initialNumToRender={12}
        // Open at the current level, with a row of solved ones above it.
        initialScrollIndex={Math.max(0, Math.floor(((firstUnsolved ?? 1) - 1) / COLUMNS) - 1)}
        windowSize={7}
        // With several columns, `index` counts rows.
        getItemLayout={(_, index) => ({
          length: rowHeight,
          offset: rowHeight * index,
          index,
        })}
        renderItem={({ item: n }) => {
          const id = idOf(n);
          const solved = !!progress.completed[id];
          const current = n === firstUnsolved;
          const locked = !solved && !current;
          const started = !solved && hasMoves(progress.games[id]?.board ?? []);
          return (
            <Pressable
              onPress={() => navigation.openLevel(id)}
              disabled={locked}
              accessibilityRole="button"
              accessibilityState={{ disabled: locked }}
              accessibilityLabel={`Level ${n}${solved ? ', solved' : locked ? ', locked' : started ? ', in progress' : ''}`}
              style={({ pressed }) => [
                styles.tile,
                { width: tileSize, height: tileSize },
                solved && styles.tileSolved,
                current && styles.tileCurrent,
                locked && styles.tileLocked,
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.tileNumber, solved && styles.tileNumberSolved]}>{n}</Text>
              {locked ? (
                <Icon name="lock" size={14} color={theme.text} />
              ) : (
                <Text style={[styles.tileMark, solved && styles.tileNumberSolved]}>
                  {solved ? '✓' : started ? '•' : ' '}
                </Text>
              )}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  subtitle: {
    fontSize: 14,
    color: theme.textMuted,
  },
  controls: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  continue: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  continueLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.onAccent,
  },
  list: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  row: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  tileSolved: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  tileCurrent: {
    borderWidth: 3,
    borderColor: theme.accent,
  },
  tileLocked: {
    opacity: 0.4,
  },
  tileNumber: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.text,
  },
  tileNumberSolved: {
    color: theme.onAccent,
  },
  tileMark: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
