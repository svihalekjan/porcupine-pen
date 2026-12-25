/** Timing of the win animation: porcupines hop one after another, then the win card opens. */

/** One porcupine's hop, up and down. */
export const HOP_MS = 360;
/** The last hop starts at most this long after the first, however many porcupines there are. */
const MAX_SPREAD_MS = 1100;
const MAX_STEP_MS = 110;
/** Short pause after the last hop before the win card covers the board. */
const REST_MS = 200;

/** With a celebration, the board stays in view this much longer. */
export const CELEBRATION_MS = 700;

/** Delay before the `order`-th porcupine (from 0) of `count` hops. */
export function hopDelay(order: number, count: number): number {
  return count < 2 ? 0 : Math.round(order * Math.min(MAX_STEP_MS, MAX_SPREAD_MS / (count - 1)));
}

/** Length of the whole animation. */
export function winWaveMs(count: number): number {
  return hopDelay(count - 1, count) + HOP_MS + REST_MS;
}
