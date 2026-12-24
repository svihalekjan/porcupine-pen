import type { CellIndex, Puzzle } from './types';

/**
 * Burrows (trial): some pens are split into two parts joined by a tunnel. Both
 * parts have the same pen id, so the rules, solver, grader and hints treat them
 * as one pen without knowing about burrows. Only drawing needs the parts.
 */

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

/** A tunnel between the two parts of a pen, from entrance to entrance. */
export interface Tunnel {
  readonly pen: number;
  readonly from: CellIndex;
  readonly to: CellIndex;
}

/** The tunnels of a board: for every split pen, the shortest way between its parts. */
export function tunnelsOf({ size, regionOf, rowOf, colOf }: Puzzle): Tunnel[] {
  const tunnels: Tunnel[] = [];
  for (const pen of new Set(regionOf)) {
    const [first, second] = penParts(regionOf, size, pen);
    if (!second) continue;
    let best: Tunnel | null = null;
    let shortest = Infinity;
    for (const from of first) {
      for (const to of second) {
        const distance = Math.hypot(rowOf[from] - rowOf[to], colOf[from] - colOf[to]);
        if (distance < shortest) {
          shortest = distance;
          best = { pen, from, to };
        }
      }
    }
    if (best) tunnels.push(best);
  }
  return tunnels;
}
