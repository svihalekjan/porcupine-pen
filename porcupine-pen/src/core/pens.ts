import type { Board, CellIndex, Puzzle } from './types';

/**
 * Pens that hold exactly their quota of porcupines, none of them in conflict.
 * This says the pen is *full*, not that its porcupines are in the right place.
 */
export function completePens(
  puzzle: Puzzle,
  board: Board,
  conflicts: ReadonlySet<CellIndex>,
): Set<number> {
  const counts = new Map<number, number>();
  const conflicted = new Set<number>();
  board.forEach((state, cell) => {
    if (state !== 'porcupine') return;
    const pen = puzzle.regionOf[cell];
    counts.set(pen, (counts.get(pen) ?? 0) + 1);
    if (conflicts.has(cell)) conflicted.add(pen);
  });
  const result = new Set<number>();
  for (const [pen, count] of counts) {
    if (count === puzzle.quota && !conflicted.has(pen)) result.add(pen);
  }
  return result;
}
