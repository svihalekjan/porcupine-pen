import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Board, CellIndex, Puzzle } from '@/core/types';
import { regionColor } from '@/constants/theme';
import { usePointerDrag } from '@/hooks/usePointerDrag';

import { Cell, type CellBorders } from './Cell';

const REGION_NAMES = ['rose', 'apricot', 'butter', 'mint', 'teal', 'sky', 'lavender', 'pink'];

interface GridProps {
  readonly puzzle: Puzzle;
  readonly board: Board;
  readonly conflicts: ReadonlySet<CellIndex>;
  readonly autoMarks: ReadonlySet<CellIndex>;
  readonly hintCell: CellIndex | null;
  /** Side length of the whole board in points. */
  readonly boardSize: number;
  readonly onTap: (cell: CellIndex) => void;
  readonly onDragMark: (cells: CellIndex[], strokeId: number) => void;
}

/**
 * Region borders: a side is thick when it is on the board edge or the cell on
 * the other side belongs to a different pen. Each cell draws only its top and
 * left sides (plus right/bottom on the last column/row) so no line is drawn twice.
 */
function computeBorders(puzzle: Puzzle): CellBorders[] {
  const { size, regionOf, rowOf, colOf } = puzzle;
  return regionOf.map((region, i) => ({
    top: rowOf[i] === 0 || regionOf[i - size] !== region,
    left: colOf[i] === 0 || regionOf[i - 1] !== region,
    right: colOf[i] === size - 1,
    bottom: rowOf[i] === size - 1,
  }));
}

export function Grid({
  puzzle,
  board,
  conflicts,
  autoMarks,
  hintCell,
  boardSize,
  onTap,
  onDragMark,
}: GridProps) {
  const { size } = puzzle;
  const cellSize = Math.floor(boardSize / size);
  const borders = useMemo(() => computeBorders(puzzle), [puzzle]);
  const labels = useMemo(
    () =>
      puzzle.regionOf.map(
        (region, i) =>
          `Row ${puzzle.rowOf[i] + 1}, column ${puzzle.colOf[i] + 1}, ${REGION_NAMES[region] ?? `pen ${region + 1}`} pen`,
      ),
    [puzzle],
  );
  const handlers = usePointerDrag({ size, cellSize, onTap, onDrag: onDragMark });

  return (
    <View
      style={[styles.grid, { width: cellSize * size, height: cellSize * size }]}
      accessibilityLabel="Puzzle board"
      {...handlers}>
      {board.map((state, i) => (
        <Cell
          key={i}
          index={i}
          state={state}
          conflict={conflicts.has(i)}
          autoMarked={autoMarks.has(i)}
          hinted={hintCell === i}
          size={cellSize}
          color={regionColor(puzzle.regionOf[i])}
          borders={borders[i]}
          accessibilityLabel={labels[i]}
          onAccessibilityTap={onTap}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // The grid claims every touch (see usePointerDrag) and the screen does not
    // scroll, so drags never move the page. This stops long-press text selection.
    userSelect: 'none',
    borderRadius: 4,
    overflow: 'hidden',
  },
});
