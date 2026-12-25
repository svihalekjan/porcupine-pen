/** Pinch-to-zoom on the board: which part of it is shown, and how two fingers change that. */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Board point `p` is shown at `p * scale + (x, y)`, measured from the board's top left corner. */
export interface Zoom extends Point {
  readonly scale: number;
}

export type TwoFingers = readonly [Point, Point];

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };
export const MAX_ZOOM = 2.5;
/** A pinch that ends below this goes back to the whole board. */
export const SNAP_ZOOM = 1.1;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const middle = ([a, b]: TwoFingers): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = ([a, b]: TwoFingers) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * The zoom after two fingers moved from `from` to `to`. What was between the fingers stays
 * between them, so moving them together shifts the board. It always fills its square of `side`.
 */
export function pinch(start: Zoom, from: TwoFingers, to: TwoFingers, side: number): Zoom {
  const scale = clamp((start.scale * distance(to)) / Math.max(distance(from), 1), 1, MAX_ZOOM);
  const before = middle(from);
  const after = middle(to);
  const shift = (origin: number, was: number, is: number) =>
    // `+ 0` turns -0 into 0.
    clamp(is - ((was - origin) / start.scale) * scale, side * (1 - scale), 0) + 0;
  return { scale, x: shift(start.x, before.x, after.x), y: shift(start.y, before.y, after.y) };
}

/** Where on the unzoomed board a touch lands. */
export const toBoard = (zoom: Zoom, point: Point): Point => ({
  x: (point.x - zoom.x) / zoom.scale,
  y: (point.y - zoom.y) / zoom.scale,
});
