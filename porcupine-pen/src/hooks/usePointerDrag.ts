import { useRef } from 'react';
import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';

import type { CellIndex } from '@/core/types';

interface Options {
  readonly size: number;
  readonly cellSize: number;
  /** A touch that started and ended without leaving its cell. */
  readonly onTap: (cell: CellIndex) => void;
  /** Cells crossed by a drag. Every call in one gesture shares the same `strokeId`. */
  readonly onDrag: (cells: CellIndex[], strokeId: number) => void;
}

interface Gesture {
  /** Grid origin in page coordinates, so moves can be converted to grid coordinates. */
  readonly originX: number;
  readonly originY: number;
  readonly startCell: CellIndex | null;
  lastCell: CellIndex | null;
  dragging: boolean;
  strokeId: number;
}

/**
 * Tap-or-drag handling for the whole grid, using React Native's responder system.
 *
 * One handler on the grid (rather than one per cell) means a drag keeps working
 * as the finger crosses cells. Cells must use `pointerEvents: 'none'` so the
 * grid is always the touch target. That makes `locationX/Y` on the first touch
 * relative to the grid, and from that we derive the grid's page origin for the
 * rest of the gesture.
 */
export function usePointerDrag({ size, cellSize, onTap, onDrag }: Options): GestureResponderHandlers {
  const gesture = useRef<Gesture | null>(null);
  const strokeCounter = useRef(0);

  const cellAt = (x: number, y: number): CellIndex | null => {
    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);
    if (row < 0 || col < 0 || row >= size || col >= size) return null;
    return row * size + col;
  };

  /**
   * Cells on the straight line from `from` to `to`, excluding `from`.
   * Fast swipes can skip cells between move events, so we fill the gap.
   */
  const cellsBetween = (from: CellIndex, to: CellIndex): CellIndex[] => {
    const r0 = Math.floor(from / size);
    const c0 = from % size;
    const r1 = Math.floor(to / size);
    const c1 = to % size;
    const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    const cells: CellIndex[] = [];
    for (let s = 1; s <= steps; s++) {
      const r = Math.round(r0 + ((r1 - r0) * s) / steps);
      const c = Math.round(c0 + ((c1 - c0) * s) / steps);
      cells.push(r * size + c);
    }
    return cells;
  };

  return {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => {
      const { pageX, pageY, locationX, locationY } = e.nativeEvent;
      const startCell = cellAt(locationX, locationY);
      gesture.current = {
        originX: pageX - locationX,
        originY: pageY - locationY,
        startCell,
        lastCell: startCell,
        dragging: false,
        strokeId: 0,
      };
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const g = gesture.current;
      if (!g || g.startCell === null || g.lastCell === null) return;
      const cell = cellAt(e.nativeEvent.pageX - g.originX, e.nativeEvent.pageY - g.originY);
      if (cell === null || cell === g.lastCell) return;

      const crossed = cellsBetween(g.lastCell, cell);
      if (!g.dragging) {
        // Leaving the first cell turns the touch into a drag, which marks that cell too.
        g.dragging = true;
        g.strokeId = ++strokeCounter.current;
        crossed.unshift(g.startCell);
      }
      g.lastCell = cell;
      onDrag(crossed, g.strokeId);
    },
    onResponderRelease: () => {
      const g = gesture.current;
      if (g && !g.dragging && g.startCell !== null) onTap(g.startCell);
      gesture.current = null;
    },
    onResponderTerminate: () => {
      gesture.current = null;
    },
  };
}
