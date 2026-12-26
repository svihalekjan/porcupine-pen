import { Pressable, Text, View } from 'react-native';

import { levelCount } from '@/core/levelRegistry';
import { DIFFICULTIES, MODES, type Mode } from '@/core/packs';
import type { Difficulty } from '@/core/types';
import { solvedCount } from '@/core/unlock';
import { Shade } from '@/components/UI/Shade';
import { makeStyles, regionColor, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** A tile per board size, leading to its levels. */
export function LevelTiles({ mode }: { readonly mode: Mode }) {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { completed } = useProgress().progress;
  return (
    <View style={styles.tiles}>
      {MODES[mode].packSizes.map((size, i) => {
        const sum = (count: (difficulty: Difficulty) => number) => DIFFICULTIES.reduce((n, d) => n + count(d), 0);
        const solved = sum((d) => solvedCount(completed, mode, size, d));
        const total = sum((d) => levelCount(mode, size, d));
        return (
          <Pressable
            key={size}
            onPress={() => navigation.openPack(mode, size)}
            accessibilityRole="button"
            accessibilityLabel={`${MODES[mode].label} ${size} by ${size} levels, ${solved} of ${total} solved`}
            style={({ pressed }) => [
              styles.tile,
              // Each size looks like a pen on the board.
              styles.penTile,
              // Four sizes: two rows of two, instead of three and a wide one.
              MODES[mode].packSizes.length === 4 && styles.halfTile,
              { backgroundColor: regionColor(theme, i) },
              pressed && styles.pressed,
            ]}>
            <Shade radius={16} />
            <Text style={styles.tileSize}>
              {size}×{size}
            </Text>
            <Text style={[styles.tileStats, styles.penTileStats]}>
              {solved}/{total}
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.max(solved > 0 ? 2 : 0, (solved / total) * 100)}%` }]} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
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
    borderRadius: 18,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  halfTile: {
    flexBasis: '45%',
  },
  tileSize: {
    fontSize: 23,
    fontWeight: '900',
    color: theme.text,
  },
  tileStats: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.textMuted,
    textAlign: 'center',
  },
  penTile: {
    borderWidth: 2,
    borderColor: theme.penBorder,
  },
  penTileStats: {
    fontWeight: '600',
    color: theme.text,
  },
  progressTrack: {
    alignSelf: 'stretch',
    height: 6,
    marginTop: 4,
    marginHorizontal: Spacing.sm,
    borderRadius: 3,
    backgroundColor: theme.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.accent,
  },
  pressed: {
    opacity: 0.75,
  },
}));
