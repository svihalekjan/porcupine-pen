import type { Board, CellIndex } from '@/core/types';

/** A board with porcupines on `cells` and everything else empty. */
export function boardWith(cellCount: number, cells: readonly CellIndex[]): Board {
  const set = new Set(cells);
  return Array.from({ length: cellCount }, (_, i) => (set.has(i) ? 'porcupine' : 'empty'));
}

/** True if every pen (region id) is one orthogonally connected area. */
export function pensAreConnected(regions: readonly number[], size: number): boolean {
  for (const id of new Set(regions)) {
    const cells = regions.flatMap((r, i) => (r === id ? [i] : []));
    const seen = new Set([cells[0]]);
    const queue = [cells[0]];
    while (queue.length > 0) {
      const i = queue.pop()!;
      const r = Math.floor(i / size);
      const c = i % size;
      const around = [r > 0 ? i - size : -1, r < size - 1 ? i + size : -1, c > 0 ? i - 1 : -1, c < size - 1 ? i + 1 : -1];
      for (const j of around) {
        if (j >= 0 && regions[j] === id && !seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

/** Same pens, ignoring how they are numbered. */
export function samePartition(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length || new Set(a).size !== new Set(b).size) return false;
  const map = new Map<number, number>();
  return a.every((value, i) => {
    const mapped = map.get(value);
    if (mapped === undefined) map.set(value, b[i]);
    return (mapped ?? b[i]) === b[i];
  });
}
