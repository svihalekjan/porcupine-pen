import { memo, useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { Puzzle } from '@/core/types';
import { useTheme } from '@/constants/theme';

/** Leaf clumps along one cell's edge. */
const CLUMPS = 4;

interface HedgeLayerProps {
  readonly puzzle: Puzzle;
  readonly cellSize: number;
  /** The level was just solved: the leaves rustle. */
  readonly rustling: boolean;
}

/** A steady pseudo-random number from 0 to 1, so leaves look irregular but never move between renders. */
function scatter(n: number): number {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

const circle = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

/**
 * SVG paths of the hedges: solid lines wherever two neighbouring cells belong
 * to different pens and around the board, leaf clumps on them, and light leaves on top.
 */
function hedgePaths({ size, regionOf }: Puzzle, cellSize: number, width: number) {
  const side = size * cellSize;
  let lines = '';
  let clumps = '';
  let leaves = '';
  let n = 0;
  const edge = (x: number, y: number, horizontal: boolean) => {
    lines += horizontal ? `M${x} ${y}h${cellSize}` : `M${x} ${y}v${cellSize}`;
    for (let k = 0; k < CLUMPS; k++) {
      n++;
      const along = ((k + 0.3 + 0.4 * scatter(n)) / CLUMPS) * cellSize;
      const across = (k % 2 === 0 ? 1 : -1) * width * (0.15 + 0.2 * scatter(n + 0.5));
      const cx = x + (horizontal ? along : across);
      const cy = y + (horizontal ? across : along);
      clumps += circle(cx, cy, width * (0.55 + 0.2 * scatter(n + 0.25)));
      if (k % 2 === 0) leaves += circle(cx - width * 0.12, cy - width * 0.15, width * 0.24);
    }
  };
  // The outer hedge is drawn half a width inside, or the board's edge would cut it off.
  const inset = width / 2;
  for (let i = 0; i < size; i++) {
    edge(i * cellSize, inset, true);
    edge(i * cellSize, side - inset, true);
    edge(inset, i * cellSize, false);
    edge(side - inset, i * cellSize, false);
  }
  regionOf.forEach((pen, cell) => {
    const col = cell % size;
    const row = Math.floor(cell / size);
    if (col < size - 1 && regionOf[cell + 1] !== pen) edge((col + 1) * cellSize, row * cellSize, false);
    if (row < size - 1 && regionOf[cell + size] !== pen) edge(col * cellSize, (row + 1) * cellSize, true);
  });
  return { lines, clumps, leaves };
}

/** The hedges between the pens, drawn over the cells. Only the leaves move, so the lines stay readable. */
export const HedgeLayer = memo(function HedgeLayer({ puzzle, cellSize, rustling }: HedgeLayerProps) {
  const { hedge, penBorderWidth: width } = useTheme();
  const reduceMotion = useReducedMotion();
  const side = puzzle.size * cellSize;
  const paths = useMemo(() => hedgePaths(puzzle, cellSize, width), [puzzle, cellSize, width]);
  const sway = useSharedValue(0);

  useEffect(() => {
    if (!rustling || reduceMotion) return;
    sway.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 70 }),
          withTiming(-1, { duration: 140 }),
          withTiming(0, { duration: 70 }),
        ),
        4,
      ),
    );
  }, [rustling, reduceMotion, sway]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: 1.6 * sway.get() }, { translateY: -0.8 * Math.abs(sway.get()) }],
  }));

  return (
    <>
      <Svg width={side} height={side} style={styles.layer}>
        <Path d={paths.lines} stroke={hedge.line} strokeWidth={width} strokeLinecap="square" fill="none" />
      </Svg>
      {hedge.leaf ? (
        <Animated.View style={[styles.layer, animated]}>
          <Svg width={side} height={side}>
            <Path d={paths.clumps} fill={hedge.line} />
            <Path d={paths.leaves} fill={hedge.leaf} />
          </Svg>
        </Animated.View>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
});
