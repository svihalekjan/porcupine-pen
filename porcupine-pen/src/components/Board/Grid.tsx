import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { tunnelsOf } from '@/core/burrows';
import { porcupinesOf } from '@/core/puzzle';
import type { Board, CellIndex, Puzzle } from '@/core/types';
import type { PorcupineMood } from '@/components/UI/PorcupineIcon';
import { makeStyles, useTheme } from '@/constants/theme';
import { usePointerDrag } from '@/hooks/usePointerDrag';

import { Cell } from './Cell';
import { FocusOutline } from './FocusOutline';
import { PenLayer } from './PenLayer';
import { hopDelay } from './winWave';

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const THIN = StyleSheet.hairlineWidth;

interface GridProps {
  readonly puzzle: Puzzle;
  readonly board: Board;
  readonly conflicts: ReadonlySet<CellIndex>;
  readonly autoMarks: ReadonlySet<CellIndex>;
  /** Cells the current hint asks the player to look at (the rest of the board is faded). */
  readonly hintFocus: readonly CellIndex[];
  /** Cells the current hint's conclusion is about (outlined). */
  readonly hintTargets: readonly CellIndex[];
  /** Groups of cells to draw a thick outline around (Academy lessons). */
  readonly outlines?: readonly (readonly CellIndex[])[];
  /** Pens holding all their porcupines (they glow). */
  readonly completePens: ReadonlySet<number>;
  /** Draw a texture on every pen, for players who can't rely on colour. */
  readonly penPatterns: boolean;
  /** The level was just solved: porcupines hop one by one. */
  readonly celebrating: boolean;
  /** Expression of the porcupines that aren't in a conflict. */
  readonly mood: PorcupineMood;
  /** Side length of the whole board in points. */
  readonly boardSize: number;
  readonly onTap: (cell: CellIndex) => void;
  /** Activation by a screen reader, which can't double-tap quickly on one cell. */
  readonly onAccessibilityTap: (cell: CellIndex) => void;
  readonly onDragMark: (cells: CellIndex[], strokeId: number) => void;
}

interface Segment {
  readonly key: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Thick pen borders as standalone bars, drawn over the cells.
 *
 * A bar is placed wherever two neighbouring cells belong to different pens.
 * Each bar is centred on the grid line and extends half its width past both ends, so
 * bars that meet at a corner overlap instead of leaving a notch. (Per-cell
 * borders can't do this: React Native joins them diagonally, which leaves
 * small gaps where lines of different widths meet.)
 */
function penSegments(puzzle: Puzzle, cellSize: number, thick: number): Segment[] {
  const { size, regionOf } = puzzle;
  const half = thick / 2;
  const segments: Segment[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const i = row * size + col;
      if (col < size - 1 && regionOf[i] !== regionOf[i + 1]) {
        segments.push({
          key: `v${i}`,
          left: (col + 1) * cellSize - half,
          top: row * cellSize - half,
          width: thick,
          height: cellSize + thick,
        });
      }
      if (row < size - 1 && regionOf[i] !== regionOf[i + size]) {
        segments.push({
          key: `h${i}`,
          left: col * cellSize - half,
          top: (row + 1) * cellSize - half,
          width: cellSize + thick,
          height: thick,
        });
      }
    }
  }
  return segments;
}

export function Grid({
  puzzle,
  board,
  conflicts,
  autoMarks,
  hintFocus,
  hintTargets,
  outlines,
  completePens,
  penPatterns,
  celebrating,
  mood,
  boardSize,
  onTap,
  onAccessibilityTap,
  onDragMark,
}: GridProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { size } = puzzle;
  const cellSize = Math.floor(boardSize / size);
  const side = cellSize * size;
  const segments = useMemo(() => penSegments(puzzle, cellSize, theme.penBorderWidth), [puzzle, cellSize, theme]);
  const gridLines = useMemo(
    () => [...Array(size - 1).keys()].map((k) => (k + 1) * cellSize),
    [size, cellSize],
  );
  const labels = useMemo(() => {
    const split = new Set(tunnelsOf(puzzle).map(({ pen }) => pen));
    return puzzle.regionOf.map(
      (region, i) =>
        `Row ${puzzle.rowOf[i] + 1}, column ${puzzle.colOf[i] + 1}, ${ORDINALS[region] ?? region + 1} garden${split.has(region) ? ' with a tunnel' : ''}`,
    );
  }, [puzzle]);
  // Twins: in each pen, the later porcupine (reading order) is the porcupette.
  const babies = useMemo(() => {
    const result = new Set<CellIndex>();
    if (puzzle.quota < 2) return result;
    const seen = new Set<number>();
    board.forEach((state, i) => {
      if (state !== 'porcupine') return;
      const region = puzzle.regionOf[i];
      if (seen.has(region)) result.add(i);
      else seen.add(region);
    });
    return result;
  }, [puzzle, board]);
  // Win animation: each porcupine's place in the wave (reading order).
  const hopOrder = useMemo(() => {
    const order = new Map<CellIndex, number>();
    if (celebrating) porcupinesOf(board).forEach((cell, i) => order.set(cell, i));
    return order;
  }, [celebrating, board]);
  const hopAfter = (cell: CellIndex): number | null => {
    const order = hopOrder.get(cell);
    return order === undefined ? null : hopDelay(order, hopOrder.size);
  };
  const focusSet = useMemo(() => new Set(hintFocus), [hintFocus]);
  const targetSet = useMemo(() => new Set(hintTargets), [hintTargets]);
  // While a hint is shown, everything it isn't about is faded (a spotlight).
  const hintActive = focusSet.size + targetSet.size > 0;
  const handlers = usePointerDrag({ size, cellSize, onTap, onDrag: onDragMark });

  return (
    <View
      style={[styles.grid, { width: side, height: side }]}
      accessibilityLabel="Puzzle board"
      {...handlers}>
      <PenLayer puzzle={puzzle} cellSize={cellSize} complete={completePens} patterns={penPatterns} />
      {board.map((state, i) => (
        <Cell
          key={i}
          index={i}
          state={state}
          conflict={conflicts.has(i)}
          autoMarked={autoMarks.has(i)}
          hint={targetSet.has(i) ? 'target' : focusSet.has(i) ? 'focus' : hintActive ? 'dim' : null}
          baby={babies.has(i)}
          mood={state !== 'porcupine' ? 'calm' : conflicts.has(i) ? 'puffed' : mood}
          size={cellSize}
          hopAfter={hopAfter(i)}
          accessibilityLabel={labels[i]}
          onAccessibilityTap={onAccessibilityTap}
        />
      ))}

      {/* Lines layer: thin cell lines, then thick pen borders, then the frame. */}
      <View style={styles.overlay}>
        {gridLines.map((offset) => (
          <View
            key={`x${offset}`}
            style={[styles.thin, { left: offset, top: 0, width: THIN, height: side }]}
          />
        ))}
        {gridLines.map((offset) => (
          <View
            key={`y${offset}`}
            style={[styles.thin, { top: offset, left: 0, height: THIN, width: side }]}
          />
        ))}
        {segments.map(({ key, ...rect }) => (
          <View key={key} style={[styles.thick, rect]} />
        ))}
        <View style={styles.frame} />
      </View>
      {outlines && outlines.length > 0 ? (
        <FocusOutline puzzle={puzzle} cellSize={cellSize} groups={outlines} />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // The grid claims every touch (see usePointerDrag) and the screen does not
    // scroll, so drags never move the page. This stops long-press text selection.
    userSelect: 'none',
    borderRadius: 6,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  thin: {
    position: 'absolute',
    backgroundColor: theme.cellLine,
  },
  thick: {
    position: 'absolute',
    backgroundColor: theme.penBorder,
  },
  frame: {
    ...StyleSheet.absoluteFill,
    borderWidth: theme.penBorderWidth,
    borderColor: theme.penBorder,
    borderRadius: 6,
  },
}));
