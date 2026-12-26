import { use, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { groupCells, type GroupRef } from '@/core/explain';
import { porcupinesOf } from '@/core/puzzle';
import { cellLabels, describeGroup } from '@/core/speech';
import type { Board, CellIndex, Puzzle } from '@/core/types';
import type { Mood } from '@/components/UI/CharacterArt';
import { SquadContext } from '@/components/UI/CharacterIcon';
import { characterFor } from '@/core/characters';
import { makeStyles, useTheme } from '@/constants/theme';
import type { BoardZoom } from '@/hooks/useBoardZoom';
import { usePointerDrag } from '@/hooks/usePointerDrag';
import { announce } from '@/hooks/useScreenReader';

import { Cell, type CellAction } from './Cell';
import { LineMarkers } from './LineMarkers';
import { PenLayer } from './PenLayer';
import { hopDelay } from '@/constants/winTiming';

/** How much finer the drawings are on a zoomed board. */
const ZOOM_DETAIL = 2;
const THIN = StyleSheet.hairlineWidth;
/** Thickness of the lines between squares with the "Bolder squares" setting. Even, so centred lines fall on whole pixels. */
const BOLD = 2;

interface GridProps {
  readonly puzzle: Puzzle;
  readonly board: Board;
  readonly conflicts: ReadonlySet<CellIndex>;
  readonly autoMarks: ReadonlySet<CellIndex>;
  /** What the current hint asks to look at: pens (the others are faded) or rows and columns (marked beside the board). */
  readonly hintFocus: readonly GroupRef[];
  /** Cells the current hint's conclusion is about (outlined). */
  readonly hintTargets: readonly CellIndex[];
  /** Pens holding all their porcupines (they glow). */
  readonly completePens: ReadonlySet<number>;
  /** Draw a texture on every pen, for players who can't rely on colour. */
  readonly penPatterns: boolean;
  /** Thicker lines between the squares. */
  readonly boldLines: boolean;
  /** The level was just solved: porcupines do their moves one by one. */
  readonly celebrating: boolean;
  /** Expression of the porcupines that aren't in a conflict. */
  readonly mood: Mood;
  /** Side length of the whole board in points. */
  readonly boardSize: number;
  /** Pinch-to-zoom, or null where the board can't be zoomed. */
  readonly zoom?: BoardZoom | null;
  readonly onTap: (cell: CellIndex) => void;
  /** Activation by a screen reader, which can't double-tap quickly on one cell. */
  readonly onAccessibilityTap: (cell: CellIndex) => void;
  /** Direct moves for screen readers, or null where only a tap makes sense (lessons). */
  readonly onPlace?: ((cell: CellIndex) => void) | null;
  readonly onToggleMark?: ((cell: CellIndex) => void) | null;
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
  completePens,
  penPatterns,
  boldLines,
  celebrating,
  mood,
  boardSize,
  zoom = null,
  onTap,
  onAccessibilityTap,
  onPlace = null,
  onToggleMark = null,
  onDragMark,
}: GridProps) {
  const theme = useTheme();
  const styles = useStyles();
  const { size } = puzzle;
  const cellSize = Math.floor(boardSize / size);
  const side = cellSize * size;
  const line = boldLines ? BOLD : THIN;
  const segments = useMemo(() => penSegments(puzzle, cellSize, theme.penBorderWidth), [puzzle, cellSize, theme]);
  const gridLines = useMemo(
    () => [...Array(size - 1).keys()].map((k) => (k + 1) * cellSize - (boldLines ? BOLD / 2 : 0)),
    [size, cellSize, boldLines],
  );
  const labels = useMemo(() => cellLabels(puzzle), [puzzle]);
  // Read from a ref, so the callback stays the same and only changed cells re-render.
  const latest = useRef({ puzzle, board, autoMarks, onAccessibilityTap, onPlace, onToggleMark });
  useEffect(() => {
    latest.current = { puzzle, board, autoMarks, onAccessibilityTap, onPlace, onToggleMark };
  });
  const onAction = useCallback((cell: CellIndex, action: CellAction) => {
    const now = latest.current;
    const read = (group: GroupRef) => announce(describeGroup(now.puzzle, now.board, now.autoMarks, group));
    switch (action) {
      case 'activate':
        return now.onAccessibilityTap(cell);
      case 'place':
        return now.onPlace?.(cell);
      case 'unmark':
        return now.onToggleMark?.(cell);
      case 'readPen':
        return read({ kind: 'pen', index: now.puzzle.regionOf[cell] });
      case 'readRow':
        return read({ kind: 'row', index: now.puzzle.rowOf[cell] });
      case 'readColumn':
        return read({ kind: 'column', index: now.puzzle.colOf[cell] });
    }
  }, []);
  const squad = use(SquadContext);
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
  const focusSet = useMemo(() => new Set(hintFocus.flatMap((group) => groupCells(puzzle, group))), [puzzle, hintFocus]);
  const fadeOthers = hintFocus.some(({ kind }) => kind === 'pen');
  const targetSet = useMemo(() => new Set(hintTargets), [hintTargets]);
  const handlers = usePointerDrag({ size, cellSize, onTap, onDrag: onDragMark, zoom });
  const detail = zoom?.zoomed ? ZOOM_DETAIL : 1;

  return (
    <View>
      <View
        style={[styles.grid, { width: side, height: side }, celebrating && !zoom?.zoomed && styles.open]}
        accessibilityLabel="Puzzle board"
        {...handlers}>
        {/* No touch may land on it, as positions are measured from the grid; screen readers still reach the cells. */}
        <Animated.View pointerEvents="box-none" style={[styles.surface, zoom?.style]}>
          <View style={[styles.pens, celebrating && styles.rounded]}>
            <PenLayer puzzle={puzzle} cellSize={cellSize} complete={completePens} patterns={penPatterns} detail={detail} />
          </View>
          {board.map((state, i) => (
            <Cell
              key={i}
              index={i}
              state={state}
              conflict={conflicts.has(i)}
              autoMarked={autoMarks.has(i)}
              hint={targetSet.has(i) ? 'target' : focusSet.has(i) ? 'focus' : null}
              faded={fadeOthers && !focusSet.has(i)}
              character={characterFor(squad, puzzle.regionOf[i])}
              mood={state !== 'porcupine' ? 'calm' : conflicts.has(i) ? 'clash' : mood}
              size={cellSize}
              detail={detail}
              hopAfter={hopAfter(i)}
              accessibilityLabel={labels[i]}
              canPlace={onPlace !== null}
              onAction={onAction}
            />
          ))}

          {/* Lines layer: thin cell lines, then thick pen borders. */}
          <View style={[styles.overlay, celebrating && styles.rounded]}>
            {gridLines.map((offset) => (
              <View
                key={`x${offset}`}
                style={[styles.thin, boldLines && styles.bold, { left: offset, top: 0, width: line, height: side }]}
              />
            ))}
            {gridLines.map((offset) => (
              <View
                key={`y${offset}`}
                style={[styles.thin, boldLines && styles.bold, { top: offset, left: 0, height: line, width: side }]}
              />
            ))}
            {segments.map(({ key, ...rect }) => (
              <View key={key} style={[styles.thick, rect]} />
            ))}
          </View>
        </Animated.View>
        <View style={styles.frame} />
      </View>
      {/* Beside the board, so they only line up with all of it in view. */}
      {!zoom?.zoomed && <LineMarkers groups={hintFocus} cellSize={cellSize} />}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  grid: {
    // The grid claims every touch (see usePointerDrag) and the screen does not
    // scroll, so drags never move the page. This stops long-press text selection.
    userSelect: 'none',
    borderRadius: 6,
    overflow: 'hidden',
    ...(theme.neon ? { boxShadow: `0 0 10px ${theme.neon}88` } : null),
  },
  /** Loners at the edge may leave the board in their celebration move; then the layers under and over them are cut to the board instead. */
  open: {
    overflow: 'visible',
  },
  pens: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  rounded: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  surface: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    flexWrap: 'wrap',
    transformOrigin: 'top left',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  thin: {
    position: 'absolute',
    backgroundColor: theme.cellLine,
  },
  bold: {
    backgroundColor: theme.cellLineBold,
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
    pointerEvents: 'none',
  },
}));
