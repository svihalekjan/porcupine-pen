import { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Path } from 'react-native-svg';

import { tunnelsOf } from '@/core/burrows';
import type { CellIndex, Puzzle } from '@/core/types';
import { makeStyles, regionColor, useTheme } from '@/constants/theme';

import { BoardSvg } from './BoardSvg';
import { boardPattern } from './penPatterns';
import { TunnelLayer } from './TunnelLayer';

interface PenLayerProps {
  readonly puzzle: Puzzle;
  readonly cellSize: number;
  /** Pens that hold all their porcupines; they glow. */
  readonly complete: ReadonlySet<number>;
  /** Draw a texture on every pen, so they don't rely on colour. */
  readonly patterns: boolean;
  /** See `BoardSvg`. */
  readonly detail: number;
}

const rectOf = (cell: CellIndex, size: number, cellSize: number) => ({
  left: (cell % size) * cellSize,
  top: Math.floor(cell / size) * cellSize,
  width: cellSize,
  height: cellSize,
});

/** The bottom layer of the board: pen colours, optional textures, the glow of full pens, and tunnels. */
export function PenLayer({ puzzle, cellSize, complete, patterns, detail }: PenLayerProps) {
  const styles = useStyles();
  const { regionOf } = puzzle;
  const pens = useMemo(() => {
    const cellsOf = new Map<number, CellIndex[]>();
    regionOf.forEach((pen, cell) => cellsOf.set(pen, [...(cellsOf.get(pen) ?? []), cell]));
    return [...cellsOf];
  }, [regionOf]);
  const tunnels = useMemo(() => tunnelsOf(puzzle), [puzzle]);

  return (
    <View style={styles.layer}>
      <PenFills puzzle={puzzle} cellSize={cellSize} patterns={patterns} detail={detail} />
      {pens.map(([pen, cells]) => (
        <PenGlow key={pen} active={complete.has(pen)} cells={cells} size={puzzle.size} cellSize={cellSize} />
      ))}
      {tunnels.length > 0 ? <TunnelLayer tunnels={tunnels} size={puzzle.size} cellSize={cellSize} detail={detail} /> : null}
    </View>
  );
}

interface PenFillsProps {
  readonly puzzle: Puzzle;
  readonly cellSize: number;
  readonly patterns: boolean;
  readonly detail: number;
}

/** Colours and textures. Memoized: they don't change while playing. */
const PenFills = memo(function PenFills({ puzzle, cellSize, patterns, detail }: PenFillsProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { size, regionOf } = puzzle;
  const side = size * cellSize;
  const pattern = patterns ? boardPattern(regionOf, size, cellSize) : null;
  return (
    <>
      {regionOf.map((pen, cell) => (
        <View
          key={cell}
          style={[styles.square, rectOf(cell, size, cellSize), { backgroundColor: regionColor(theme, pen) }]}
        />
      ))}
      {pattern && (
        <BoardSvg side={side} detail={detail}>
          <Path d={pattern.stroke} stroke={theme.patternInk} strokeWidth={cellSize * 0.03} fill="none" />
          <Path d={pattern.fill} fill={theme.patternInk} />
        </BoardSvg>
      )}
    </>
  );
});

interface PenGlowProps {
  readonly active: boolean;
  readonly cells: readonly CellIndex[];
  readonly size: number;
  readonly cellSize: number;
}

/**
 * Light over one pen: flashes when `active` turns on, then settles to a soft
 * glow while it stays on. Memoized, so a move only touches pens it fills or empties.
 */
const PenGlow = memo(function PenGlow({ active, cells, size, cellSize }: PenGlowProps) {
  const styles = useStyles();
  const { glowRest } = useTheme();
  const reduceMotion = useReducedMotion();
  // Starts at its resting value, so pens already full in a saved game don't flash.
  const opacity = useSharedValue(active ? glowRest : 0);
  const wasActive = useRef(active);

  useEffect(() => {
    const rest = active ? glowRest : 0;
    const changed = wasActive.current !== active;
    wasActive.current = active;
    // Not a move (e.g. another theme was picked), or no animations wanted.
    if (!changed || reduceMotion) opacity.set(rest);
    else if (active) opacity.set(withSequence(withTiming(0.9, { duration: 160 }), withTiming(rest, { duration: 520 })));
    else opacity.set(withTiming(0, { duration: 160 }));
  }, [active, glowRest, reduceMotion, opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View style={[styles.layer, animated]}>
      {cells.map((cell) => (
        <View key={cell} style={[styles.square, styles.glow, rectOf(cell, size, cellSize)]} />
      ))}
    </Animated.View>
  );
});

const useStyles = makeStyles((theme) => ({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  square: {
    position: 'absolute',
  },
  glow: {
    backgroundColor: theme.penGlow,
  },
}));
