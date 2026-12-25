/**
 * Makes big Twins layouts (10×10 to 12×12) for the bundled level pool.
 *
 * `core/generator.ts` can't change (saved Endless puzzles are rebuilt with it) and is far too
 * slow for 11×11 and up, so these lists have their own generator. It differs in three ways:
 *
 * - the solver in core/fastSolver.ts
 * - some pens are shrunk first; small pens leave fewer possible solutions
 * - layouts with a long search are dropped at once: a new one is quicker than repairing them
 *
 * Together about 0.4 s per fair 11×11 puzzle, 3.5 s for 12×12 (hard ones are rare: about 40 s each).
 */
import { solveFast } from '../src/core/fastSolver';
import { buildRegions, orthogonalNeighbours, randomPlacement, staysConnectedWithout } from '../src/core/generator';
import { analysePuzzle, difficultyOf } from '../src/core/grader';
import { mulberry32, randomInt, shuffled, type Random } from '../src/core/prng';
import { createPuzzle } from '../src/core/puzzle';
import type { CellIndex, LevelDefinition } from '../src/core/types';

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
