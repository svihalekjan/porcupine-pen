import { useRef } from 'react';
import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';

import type { CellIndex } from '@/core/types';
import { NO_ZOOM, pinch, toBoard, type TwoFingers, type Zoom } from '@/core/zoom';

import type { BoardZoom } from './useBoardZoom';

/** A drag starts this long after the touch, so the second finger of a pinch can land before anything is marked. */
const DRAG_DELAY_MS = 80;
/** A second finger this far outside the board still counts, e.g. when zooming in on a corner. */
const REACH = 40;

interface Options {
  readonly size: number;
  readonly cellSize: number;
  /** A touch that started and ended without leaving its cell. */
  readonly onTap: (cell: CellIndex) => void;
  /** Cells crossed by a drag. Every call in one gesture shares the same `strokeId`. */
  readonly onDrag: (cells: CellIndex[], strokeId: number) => void;
  readonly zoom: BoardZoom | null;
}

interface Gesture {
  /** Grid origin in page coordinates, so moves can be converted to grid coordinates. */
  readonly originX: number;
  readonly originY: number;
  readonly startedAt: number;
  readonly startCell: CellIndex | null;
  lastCell: CellIndex | null;
  dragging: boolean;
  strokeId: number;
  /** Two fingers are, or were, on the board: nothing is marked until both are lifted. */
  zooming: boolean;
  /** Where the current pinch began, and with which fingers. */
  pinch: { readonly ids: string; readonly from: TwoFingers; readonly zoom: Zoom } | null;
}

/**
 * Tap-or-drag handling for the whole grid, using React Native's responder system.
 *
 * One handler on the grid (rather than one per cell) means a drag keeps working
 * as the finger crosses cells. Cells must use `pointerEvents: 'none'` so the
 * grid is always the touch target. That makes `locationX/Y` on the first touch
 * relative to the grid, and from that we derive the grid's page origin for the
 * rest of the gesture.
 *
 * One finger always marks; two fingers zoom and move the board, if `zoom` is given.
 */
export function usePointerDrag({ size, cellSize, onTap, onDrag, zoom }: Options): GestureResponderHandlers {
  const gesture = useRef<Gesture | null>(null);
  const strokeCounter = useRef(0);

  const cellAt = (touchX: number, touchY: number): CellIndex | null => {
    const { x, y } = toBoard(zoom?.current() ?? NO_ZOOM, { x: touchX, y: touchY });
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

  /** Zooms while two fingers are down. Returns whether this gesture is a pinch. */
  const zoomWith = (g: Gesture, e: GestureResponderEvent): boolean => {
    if (!zoom || g.dragging) return false;
    const side = size * cellSize;
    const within = (value: number) => value > -REACH && value < side + REACH;
    const fingers = e.nativeEvent.touches
      .map(({ identifier, pageX, pageY }) => ({ id: identifier, x: pageX - g.originX, y: pageY - g.originY }))
      // Not a thumb resting elsewhere on the screen. Fingers of a pinch may leave the board.
      .filter(({ x, y }) => g.pinch !== null || (within(x) && within(y)));
    if (fingers.length !== 2) {
      g.pinch = null;
      return g.zooming;
    }
    g.zooming = true;
    if (zoom.locked) return true;
    const ids = fingers.map(({ id }) => id).join();
    const now: TwoFingers = [fingers[0], fingers[1]];
    if (g.pinch?.ids !== ids) g.pinch = { ids, from: now, zoom: zoom.current() };
    else zoom.move(pinch(g.pinch.zoom, g.pinch.from, now, side));
    return true;
  };

  const dragTo = (g: Gesture, e: GestureResponderEvent) => {
    if (g.startCell === null || g.lastCell === null) return;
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
        startedAt: Date.now(),
        startCell,
        lastCell: startCell,
        dragging: false,
        strokeId: 0,
        zooming: false,
        pinch: null,
      };
      zoomWith(gesture.current, e);
    },
    // Another finger landed.
    onResponderStart: (e: GestureResponderEvent) => {
      if (gesture.current) zoomWith(gesture.current, e);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const g = gesture.current;
      if (!g || zoomWith(g, e)) return;
      if (zoom && !g.dragging && Date.now() - g.startedAt < DRAG_DELAY_MS) return;
      dragTo(g, e);
    },
    onResponderRelease: (e: GestureResponderEvent) => {
      const g = gesture.current;
      gesture.current = null;
      if (!g) return;
      if (g.zooming) {
        zoom?.settle();
        return;
      }
      // A quick swipe can end before it counted as a drag.
      dragTo(g, e);
      if (!g.dragging && g.startCell !== null) onTap(g.startCell);
    },
    onResponderTerminate: () => {
      if (gesture.current?.zooming) zoom?.settle();
      gesture.current = null;
    },
  };
}
