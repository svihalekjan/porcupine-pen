/**
 * Validates every bundled level exactly as shipped (src/core/pool/).
 *
 *   npm run validate-pool
 *
 * For each mode, board size and difficulty list it checks that the list has
 * between the earlier pack's levels (see below) and LEVELS_PER_LIST levels (some lists ship shorter and grow in
 * later updates), and that every level decodes to `size`
 * connected pens, has exactly one solution, is graded as its list's
 * difficulty and is not a duplicate (rotations and mirror images count).
 * Uses the quick solver, as the game's own needs up to a second per Twins 12×12 (generate-pool
 * checks every new level with that one).
 * Also checks that levels 1–10 of each list are the earlier 30-level pack
 * puzzles, which migrated progress relies on.
 */
import { canonicalKey, codecOf } from '../src/core/codec';
import { solveFast } from '../src/core/fastSolver';
import { analysePuzzle, difficultyOf } from '../src/core/grader';
import { LEGACY_PACK_DATA } from '../src/core/legacyPackData';
import { DIFFICULTIES, LEVELS_PER_LIST, MODE_LIST, MODES } from '../src/core/packs';
import { POOL } from '../src/core/pool';
import { createPuzzle } from '../src/core/puzzle';

/** Same pens, ignoring how they are numbered. */
function samePartition(a: readonly number[], b: readonly number[]): boolean {
  const map = new Map<number, number>();
  return a.every((value, i) => {
    const mapped = map.get(value);
    if (mapped === undefined) map.set(value, b[i]);
    return (mapped ?? b[i]) === b[i];
  }) && new Set(a).size === new Set(b).size;
}

const started = Date.now();
const problems: string[] = [];
let checked = 0;
const counts: string[] = [];

for (const mode of MODE_LIST) {
  const quota = MODES[mode].quota;
  const { length, encode, decode } = codecOf(mode);
  for (const size of [...MODES[mode].retiredSizes, ...MODES[mode].packSizes]) {
    const lists = POOL[`${mode}-${size}`];
    if (!lists) {
      problems.push(`${mode}-${size}: missing`);
      continue;
    }
    const width = length(size);
    for (const difficulty of DIFFICULTIES) {
      const name = `${mode}-${size}-${difficulty}`;
      const list = lists[difficulty];
      const count = list.length / width;
      const legacy = (LEGACY_PACK_DATA[`${mode}-${size}`] ?? []).filter(([, code]) => code === difficulty[0]);
      if (!Number.isInteger(count) || count < legacy.length || count > LEVELS_PER_LIST) {
        problems.push(`${name}: ${count} levels, expected ${legacy.length}–${LEVELS_PER_LIST}`);
        continue;
      }
      counts.push(`${name} ${count}`);
      const seen = new Set<string>();
      for (let n = 1; n <= count; n++) {
        const label = `${name}-${n}`;
        const regions = decode(list.slice((n - 1) * width, n * width), size);
        checked++;
        if (!regions || new Set(regions).size !== size) {
          problems.push(`${label}: bad pens`);
          continue;
        }
        const key = canonicalKey(regions, size, encode);
        if (seen.has(key)) problems.push(`${label}: duplicate`);
        seen.add(key);
        const puzzle = createPuzzle({ id: label, name: '', size, quota, regions });
        if (solveFast(puzzle, 2).solutions.length !== 1) problems.push(`${label}: not exactly one solution`);
        const grade = difficultyOf(analysePuzzle(puzzle), quota);
        if (grade !== difficulty) problems.push(`${label}: graded ${grade}`);
        if (n <= legacy.length && !samePartition(regions, [...legacy[n - 1][0]].map(Number))) {
          problems.push(`${label}: differs from the earlier pack level it replaces`);
        }
      }
    }
    console.log(`${mode}-${size}: ok so far (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  }
}

if (problems.length > 0) {
  console.error(`${problems.length} problems:\n${problems.slice(0, 50).join('\n')}`);
  process.exit(1);
}
console.log(counts.join('\n'));
console.log(`All ${checked} levels valid in ${((Date.now() - started) / 1000).toFixed(1)}s`);
