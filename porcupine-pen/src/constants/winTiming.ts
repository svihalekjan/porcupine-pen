/** Timing of the win animation: porcupines do their moves one after another, then the win card opens. */

/** One porcupine's celebration move. */
export const MOVE_MS = 640;
/** The last move starts at most this long after the first, however many porcupines there are. */
const MAX_SPREAD_MS = 1100;
const MAX_STEP_MS = 110;
/** Short pause after the last move before the win card covers the board. */
const REST_MS = 200;

/** With a celebration, the board stays in view this much longer. */
export const CELEBRATION_MS = 700;

/** Delay before the `order`-th porcupine (from 0) of `count` starts its move. */
export function hopDelay(order: number, count: number): number {
  return count < 2 ? 0 : Math.round(order * Math.min(MAX_STEP_MS, MAX_SPREAD_MS / (count - 1)));
}

/** Length of the whole animation. */
export function winWaveMs(count: number): number {
  return hopDelay(count - 1, count) + MOVE_MS + REST_MS;
}
