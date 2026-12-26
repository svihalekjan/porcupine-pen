import type { CellIndex, Puzzle } from './types';

/**
 * Underpass: some pens are split into two parts joined by an underpass. Both parts
 * have the same pen id, so the rules, solver, grader and hints treat them as one
 * pen without knowing about burrows. Only drawing and the generator need the parts.
 */

/** Most split pens in one level. Fixed: the stored levels have room for exactly this many. */
export const MAX_TUNNELS = 3;

/** The connected areas of one pen, largest first. Normal pens have exactly one. */
export function penParts(regions: readonly number[], size: number, pen: number): CellIndex[][] {
  const left = new Set<CellIndex>();
  regions.forEach((id, cell) => {
    if (id === pen) left.add(cell);
  });
  const parts: CellIndex[][] = [];
  while (left.size > 0) {
    const [start] = left;
    left.delete(start);
    const part = [start];
    // `part` grows while it is walked.
    for (const cell of part) {
      const col = cell % size;
      const around = [cell - size, cell + size, ...(col > 0 ? [cell - 1] : []), ...(col < size - 1 ? [cell + 1] : [])];
      for (const next of around) if (left.delete(next)) part.push(next);
    }
    parts.push(part);
  }
  return parts.sort((a, b) => b.length - a.length);
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** A tunnel between the two parts of a pen, from entrance to entrance. */
export interface Tunnel {
  readonly pen: number;
  readonly from: CellIndex;
  readonly to: CellIndex;
  /** Its curve in cells from the top left corner: start, control point and end of a quadratic Bézier. */
  readonly curve: readonly [Point, Point, Point];
}

/** How far the middle of an underpass is from the straight line, so it doesn't look like a border. */
const BEND = 0.45;
/** Tunnels closer than this look like they cross. */
const CLEARANCE = 0.4;
/** A detour of this many cells is better than a crossing. */
const CROSSING_COST = 2.5;

function pointsOn([a, b, c]: Tunnel['curve']): Point[] {
  return Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const mix = (from: number, by: number, to: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * by + t ** 2 * to;
    return { x: mix(a.x, b.x, c.x), y: mix(a.y, b.y, c.y) };
  });
}

/** The tunnels of a board: for every split pen a short way between its parts, clear of the other tunnels if possible. */
export function tunnelsOf({ size, regionOf, rowOf, colOf }: Puzzle): Tunnel[] {
  const tunnels: Tunnel[] = [];
  const taken: Point[] = [];
  // Entrances sit low in their cell, so they peek out under a porcupine.
  const entrance = (cell: CellIndex): Point => ({ x: colOf[cell] + 0.5, y: rowOf[cell] + 0.72 });

  for (const pen of new Set(regionOf)) {
    const [first, second] = penParts(regionOf, size, pen);
    if (!second) continue;
    const pairs = first
      .flatMap((from) => second.map((to) => ({ from, to, length: Math.hypot(rowOf[from] - rowOf[to], colOf[from] - colOf[to]) })))
      .sort((a, b) => a.length - b.length);
    let best: Tunnel | null = null;
    let lowest = Infinity;
    for (const { from, to, length } of pairs) {
      if (length >= lowest) break;
      const [a, b] = [entrance(from), entrance(to)];
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
      const inward = normal.x * (size / 2 - middle.x) + normal.y * (size / 2 - middle.y) >= 0 ? 1 : -1;
      for (const side of [inward, -inward]) {
        const control = { x: middle.x + normal.x * BEND * 2 * side, y: middle.y + normal.y * BEND * 2 * side };
        const curve = [a, control, b] as const;
        const points = pointsOn(curve);
        const outside = points.some(({ x, y }) => Math.min(x, y, size - x, size - y) < 0.2);
        const crosses = points.some((p) => taken.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < CLEARANCE));
        const cost = length + (crosses ? CROSSING_COST : 0) + (outside ? size : 0) + (side === inward ? 0 : 0.1);
        if (cost < lowest) {
          lowest = cost;
          best = { pen, from, to, curve };
        }
      }
    }
    if (best) {
      tunnels.push(best);
      taken.push(...pointsOn(best.curve));
    }
  }
  return tunnels;
}
