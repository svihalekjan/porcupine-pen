import { createGradingContext } from './grader';
import type { CellIndex, Puzzle } from './types';

const OPEN = 0;
const PLACED = 1;
const OUT = 2;

interface FastResult {
  readonly solutions: readonly (readonly CellIndex[])[];
  /** False when the search was cut short, so there may be more solutions. */
  readonly finished: boolean;
}

/**
 * Finds up to `limit` solutions, branching on the group with the least choice and applying forced moves.
 *
 * Finds the same solutions as `solve` in solver.ts, but in another order and up to 1000 times faster on
 * Twins 12×12. The generators must keep using `solve`: which solution comes first decides what they build,
 * and saved Endless puzzles are rebuilt from their seed.
 */
export function solveFast(puzzle: Puzzle, limit: number, maxNodes = Infinity): FastResult {
  const { groups, neighbours, groupOf } = createGradingContext(puzzle);
  const { size, cellCount, quota } = puzzle;
  // Typed arrays and plain loops: generating levels spends most of its time here.
  const groupsOf = new Uint8Array(cellCount * 3);
  for (let cell = 0; cell < cellCount; cell++) {
    for (let kind = 0; kind < 3; kind++) groupsOf[cell * 3 + kind] = kind * size + groupOf[kind][cell];
  }
  const status = new Uint8Array(cellCount);
  const need = new Int8Array(groups.length).fill(quota);
  const open = Int16Array.from(groups, (cells) => cells.length);
  const trail: CellIndex[] = [];
  const changed: number[] = [];
  const solutions: CellIndex[][] = [];
  let nodes = 0;

  /** Returns false on a contradiction; the caller then undoes everything since its mark. */
  const set = (cell: CellIndex, value: typeof PLACED | typeof OUT): boolean => {
    if (status[cell] !== OPEN) return status[cell] === value;
    status[cell] = value;
    trail.push(cell);
    let possible = true;
    for (let i = cell * 3; i < cell * 3 + 3; i++) {
      const group = groupsOf[i];
      open[group]--;
      if (value === PLACED) need[group]--;
      if (need[group] < 0 || open[group] < need[group]) possible = false;
      changed.push(group);
    }
    if (!possible || value === OUT) return possible;
    const around = neighbours[cell];
    for (let i = 0; i < around.length; i++) if (!set(around[i], OUT)) return false;
    return true;
  };

  /** Full groups rule out the rest; groups that need every open cell get them. */
  const settle = (): boolean => {
    while (changed.length > 0) {
      const group = changed.pop()!;
      if (open[group] === 0 || (need[group] > 0 && open[group] > need[group])) continue;
      const value = need[group] === 0 ? OUT : PLACED;
      const cells = groups[group];
      for (let i = 0; i < cells.length; i++) {
        if (status[cells[i]] === OPEN && !set(cells[i], value)) return false;
      }
    }
    return true;
  };

  const undo = (mark: number): void => {
    changed.length = 0;
    while (trail.length > mark) {
      const cell = trail.pop()!;
      for (let i = cell * 3; i < cell * 3 + 3; i++) {
        const group = groupsOf[i];
        open[group]++;
        if (status[cell] === PLACED) need[group]++;
      }
      status[cell] = OPEN;
    }
  };

  const search = (): void => {
    if (++nodes > maxNodes) return;
    let tightest = -1;
    let least = Infinity;
    for (let group = 0; group < groups.length; group++) {
      if (need[group] === 0) continue;
      const choice = (open[group] - need[group]) * (need[group] === 1 ? 1 : 1.5);
      if (choice < least) {
        least = choice;
        tightest = group;
      }
    }
    if (tightest === -1) {
      solutions.push([...status.keys()].filter((cell) => status[cell] === PLACED));
      return;
    }
    // Its cell that rules out the most others.
    let best = -1;
    let most = -1;
    for (const cell of groups[tightest]) {
      if (status[cell] !== OPEN) continue;
      const around = neighbours[cell];
      let count = 0;
      for (let i = 0; i < around.length; i++) if (status[around[i]] === OPEN) count++;
      if (count > most) {
        most = count;
        best = cell;
      }
    }
    for (const value of [PLACED, OUT] as const) {
      const mark = trail.length;
      if (set(best, value) && settle()) search();
      undo(mark);
      if (solutions.length >= limit || nodes > maxNodes) return;
    }
  };

  search();
  return { solutions, finished: nodes <= maxNodes };
}
