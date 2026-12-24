import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { tunnelsOf } from '@/core/burrows';
import { porcupinesOf } from '@/core/puzzle';
import type { Board, CellIndex, Puzzle } from '@/core/types';
import type { PorcupineMood } from '@/components/UI/PorcupineIcon';
import { makeStyles } from '@/constants/theme';
import { usePointerDrag } from '@/hooks/usePointerDrag';

import { Cell } from './Cell';
import { FocusOutline } from './FocusOutline';
import { HedgeLayer } from './HedgeLayer';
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
  const styles = useStyles();
  const { size } = puzzle;
  const cellSize = Math.floor(boardSize / size);
  const side = cellSize * size;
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

      {/* Lines layer: thin cell lines, then the hedges between pens and around the board. */}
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
        <HedgeLayer puzzle={puzzle} cellSize={cellSize} rustling={celebrating} />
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
}));
