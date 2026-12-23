import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { CellIndex, Puzzle } from '@/core/types';
import { makeStyles } from '@/constants/theme';

const WIDTH = 7;

interface FocusOutlineProps {
  readonly puzzle: Puzzle;
  readonly cellSize: number;
  /** Each group (a pen, row or column) gets its own outline. */
  readonly groups: readonly (readonly CellIndex[])[];
}

/** Bars along the outer edge of a group, kept inside the board. */
function edges(cells: readonly CellIndex[], size: number, cellSize: number) {
  const inside = new Set(cells);
  const side = size * cellSize;
  const clamp = (v: number) => Math.min(Math.max(v - WIDTH / 2, 0), side - WIDTH);
  const has = (row: number, col: number) =>
    row >= 0 && row < size && col >= 0 && col < size && inside.has(row * size + col);
  return cells.flatMap((cell) => {
    const row = Math.floor(cell / size);
    const col = cell % size;
    const vertical = { top: row * cellSize - WIDTH / 2, width: WIDTH, height: cellSize + WIDTH };
    const horizontal = { left: col * cellSize - WIDTH / 2, width: cellSize + WIDTH, height: WIDTH };
    return [
      ...(has(row, col - 1) ? [] : [{ key: `l${cell}`, left: clamp(col * cellSize), ...vertical }]),
      ...(has(row, col + 1) ? [] : [{ key: `r${cell}`, left: clamp((col + 1) * cellSize), ...vertical }]),
      ...(has(row - 1, col) ? [] : [{ key: `t${cell}`, top: clamp(row * cellSize), ...horizontal }]),
      ...(has(row + 1, col) ? [] : [{ key: `b${cell}`, top: clamp((row + 1) * cellSize), ...horizontal }]),
    ];
  });
}

/** A thick outline around the pens or lines to look at. It blinks twice when it appears. */
export function FocusOutline({ puzzle, cellSize, groups }: FocusOutlineProps) {
  const styles = useStyles();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.set(withRepeat(withTiming(0.2, { duration: 260 }), 4, true));
  }, [opacity, reduceMotion]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View style={[styles.layer, animated]}>
      {groups.flatMap((cells, g) =>
        edges(cells, puzzle.size, cellSize).map(({ key, ...rect }) => (
          <View key={`${g}${key}`} style={[styles.bar, rect]} />
        )),
      )}
    </Animated.View>
  );
}

const useStyles = makeStyles((theme) => ({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  bar: {
    position: 'absolute',
    borderRadius: WIDTH / 2,
    backgroundColor: theme.accent,
  },
}));
