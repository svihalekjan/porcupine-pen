/**
 * Makes big Twins layouts (10×10 to 12×12) for the bundled level pool.
 *
 * `core/generator.ts` can't change (saved Endless puzzles are rebuilt with it) and is far too
 * slow for 11×11 and up, so these lists have their own generator. It differs in three ways:
 *
 * - a solver that always works on the tightest row, column or pen
 * - some pens are shrunk first; small pens leave fewer possible solutions
 * - layouts with a long search are dropped at once: a new one is quicker than repairing them
 *
 * Together about 0.4 s per fair 11×11 puzzle, 3.5 s for 12×12 (hard ones are rare: about 40 s each).
 */
import { buildRegions, orthogonalNeighbours, randomPlacement, staysConnectedWithout } from '../src/core/generator';
import { analysePuzzle, createGradingContext, difficultyOf } from '../src/core/grader';
import { mulberry32, randomInt, shuffled, type Random } from '../src/core/prng';
import { createPuzzle } from '../src/core/puzzle';
import type { CellIndex, LevelDefinition, Puzzle } from '../src/core/types';

const QUOTA = 2;
/**
 * Per board size: the share of pens made small (more = easier puzzles, found sooner), and the
 * longest search for solutions. Found by trying; changing them changes the levels a seed gives.
 */
const TUNING: Readonly<Record<number, { readonly smallPens: number; readonly maxNodes: number }>> = {
  10: { smallPens: 0.3, maxNodes: 4000 },
  11: { smallPens: 0.45, maxNodes: 800 },
  12: { smallPens: 0.55, maxNodes: 1000 },
};
const SMALLEST_PEN = 3;
const LARGEST_SMALL_PEN = 6;

const OPEN = 0;
const PLACED = 1;
const OUT = 2;

interface FastResult {
  readonly solutions: readonly (readonly CellIndex[])[];
  /** False when the search was cut short, so there may be more solutions. */
  readonly finished: boolean;
}

/** Finds up to `limit` solutions, branching on the group with the least choice and applying forced moves. */
export function solveFast(puzzle: Puzzle, limit: number, maxNodes = Infinity): FastResult {
  const { groups, neighbours, groupOf } = createGradingContext(puzzle);
  const { size, cellCount, quota } = puzzle;
  // Typed arrays and plain loops: nearly all generation time is spent here.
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

/** Shrinks a random share of the pens by giving cells at their edges to the others. Mutates `regions`. */
function shrinkPens(random: Random, size: number, regions: number[], seeds: ReadonlySet<CellIndex>): void {
  const pens = shuffled(random, [...Array(size).keys()]);
  const small = new Set(pens.slice(0, Math.round(size * TUNING[size].smallPens)));
  for (const pen of small) {
    const target = SMALLEST_PEN + randomInt(random, LARGEST_SMALL_PEN - SMALLEST_PEN + 1);
    for (;;) {
      const cells = regions.flatMap((other, cell) => (other === pen ? [cell] : []));
      if (cells.length <= target) break;
      const moves = cells
        .filter((cell) => !seeds.has(cell) && staysConnectedWithout(size, regions, cell))
        .flatMap((cell) =>
          orthogonalNeighbours(cell, size).flatMap((other) => (small.has(regions[other]) ? [] : [{ cell, to: regions[other] }])),
        );
      if (moves.length === 0) break;
      const { cell, to } = moves[randomInt(random, moves.length)];
      regions[cell] = to;
    }
  }
}

/** Moves cells between pens until the intended solution is the only one (see `repair` in core/generator.ts). */
function repair(random: Random, size: number, regions: number[], seeds: ReadonlySet<CellIndex>): boolean {
  for (let move = 0; move < size * size; move++) {
    const puzzle = createPuzzle({ id: 'candidate', name: '', size, quota: QUOTA, regions });
    const { solutions, finished } = solveFast(puzzle, 2, TUNING[size].maxNodes);
    // Moving a cell to another pen breaks every solution that uses it, so prefer cells that both use.
    const uses = new Map<CellIndex, number>();
    for (const cell of solutions.flat()) if (!seeds.has(cell)) uses.set(cell, (uses.get(cell) ?? 0) + 1);
    if (uses.size === 0) return finished && solutions.length === 1;

    let most = 0;
    let moves: { readonly cell: CellIndex; readonly to: number }[] = [];
    for (const [cell, count] of uses) {
      if (count < most || !staysConnectedWithout(size, regions, cell)) continue;
      const others = orthogonalNeighbours(cell, size).filter((other) => regions[other] !== regions[cell]);
      if (others.length === 0) continue;
      if (count > most) moves = [];
      most = count;
      moves.push(...others.map((other) => ({ cell, to: regions[other] })));
    }
    if (moves.length === 0) return false;
    const { cell, to } = moves[randomInt(random, moves.length)];
    regions[cell] = to;
  }
  return false;
}

/** The first fair puzzle found from `seed`, of any difficulty. Deterministic. */
export function generateBigTwins(size: number, seed: number): LevelDefinition {
  const random = mulberry32(seed);
  for (;;) {
    const solution = randomPlacement(random, size, QUOTA);
    const regions = solution && buildRegions(random, size, QUOTA, solution);
    if (!regions) continue;
    const seeds = new Set(solution);
    shrinkPens(random, size, regions, seeds);
    if (!repair(random, size, regions, seeds)) continue;
    const level = { id: `twins-${size}-${seed}`, name: '', size, quota: QUOTA, regions } as const;
    const difficulty = difficultyOf(analysePuzzle(createPuzzle(level)), QUOTA);
    if (difficulty) return { ...level, difficulty };
  }
}
