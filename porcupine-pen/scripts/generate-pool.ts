/**
 * Builds the bundled level pool: up to 1000 levels for every mode, board size
 * and difficulty, written to src/core/pool/*.ts.
 *
 *   npm run generate-pool                      fill every list to 1000, then write
 *   npm run generate-pool -- --cap twins-10-easy=300,twins-10-medium=300
 *                                              stop those lists at 300 for now
 *   npm run generate-pool -- --only burrows    just this mode; the other files stay as they are
 *   npm run generate-pool -- combine           only write what is already generated
 *
 * Lists are append-only: levels already in src/core/pool/ keep their position
 * (players' progress is stored by level number) and new levels are added after
 * them. A short list is fine; it can be filled up by a later run.
 *
 * Generation is slow (about 3 hours of CPU for 300 hard Twins 12×12), so it runs in parallel
 * worker processes and saves each batch of 50 candidates under .pool-work/.
 * Re-running resumes where it stopped. The output is deterministic.
 *
 * Every shipped level is decoded from its final stored form and checked:
 * exactly one solution, `size` connected pens, graded exactly as its
 * difficulty, and no duplicates (rotations and mirror images count as
 * duplicates). Levels 1–10 of each list are the earlier 30-level packs, so
 * existing progress keeps pointing at the same puzzles.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';

import { generateBurrowLevel } from '../src/core/burrowGenerator';
import { canonicalKey, codecOf } from '../src/core/codec';
import { generateLevel } from '../src/core/generator';
import { analysePuzzle, difficultyOf } from '../src/core/grader';
import { LEGACY_PACK_DATA } from '../src/core/legacyPackData';
import { DIFFICULTIES, MODE_LIST, MODES, type Mode } from '../src/core/packs';
import { seedFromString } from '../src/core/prng';
import { createPuzzle } from '../src/core/puzzle';
import { solve } from '../src/core/solver';
import type { Difficulty, LevelDefinition, Quota } from '../src/core/types';
import { generateBigTwins } from './twinsGenerator';

const LEVELS_PER_LIST = 1000;
const BATCH = 50;
const ROOT = join(__dirname, '..');
const WORK = join(ROOT, '.pool-work');
const OUT = join(ROOT, 'src', 'core', 'pool');

interface Bucket {
  readonly mode: Mode;
  readonly size: number;
  readonly difficulty: Difficulty;
}
const bucketName = (b: Bucket) => `${b.mode}-${b.size}-${b.difficulty}`;
const onlyMode = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (onlyMode && !MODE_LIST.some((mode) => mode === onlyMode)) throw new Error(`bad --only ${onlyMode}`);
const BUCKETS: Bucket[] = MODE_LIST.filter((mode) => !onlyMode || mode === onlyMode).flatMap((mode) =>
  [...MODES[mode].retiredSizes, ...MODES[mode].packSizes].flatMap((size) => DIFFICULTIES.map((difficulty) => ({ mode, size, difficulty }))),
);

/**
 * Big Twins boards: fair puzzles are rare, so none is thrown away for having another difficulty
 * than asked. Their three lists share one stream of candidates.
 */
const isShared = (mode: Mode, size: number) => mode === 'twins' && size >= 10;
/** Where a list's candidates are kept under .pool-work/. */
const sourceOf = (b: Bucket) => (isShared(b.mode, b.size) ? `${b.mode}-${b.size}-any` : bucketName(b));

interface Candidate {
  /** Only in shared sources. */
  readonly difficulty?: Difficulty;
  readonly k: number;
  readonly code: string;
  readonly effort: number;
}

/** Effort score, used to order levels from easier to harder within a list. */
function effortOf(level: LevelDefinition): number {
  const r = analysePuzzle(createPuzzle(level));
  return r.shallowSteps + 2 * r.pigeonholeSteps + 4 * r.chainSteps;
}

// ---------------------------------------------------------------- worker ---

/** Generates candidates k = from..to-1 for one source into one batch file. */
function runBatch(name: string, from: number, to: number): void {
  const [mode, sizeText, difficulty] = name.split('-') as [Mode, string, Difficulty | 'any'];
  const size = Number(sizeText);
  const quota = MODES[mode].quota;
  const lines: string[] = [];
  for (let k = from; k < to; k++) {
    const seed = seedFromString(`pool:${name}:${k}`);
    if (difficulty === 'any') {
      const level = generateBigTwins(size, seed);
      const code = codecOf(mode).encode(level.regions, size);
      lines.push(JSON.stringify({ k, code, effort: effortOf(level), difficulty: level.difficulty } satisfies Candidate));
      continue;
    }
    const options = { size, difficulty, seed, maxAttempts: 400 };
    const level = mode === 'burrows' ? generateBurrowLevel(options) : generateLevel({ ...options, quota });
    // Only exact difficulty matches; the generator's "closest" fallback is dropped.
    if (!level || level.difficulty !== difficulty) continue;
    const candidate: Candidate = { k, code: codecOf(mode).encode(level.regions, size), effort: effortOf(level) };
    lines.push(JSON.stringify(candidate));
  }
  const dir = join(WORK, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${String(from).padStart(5, '0')}.jsonl`), lines.join('\n') + '\n');
}

// ------------------------------------------------------------ validation ---

function check(code: string, mode: Mode, size: number, quota: Quota, difficulty: Difficulty): string | null {
  const regions = codecOf(mode).decode(code, size);
  if (!regions) return 'does not decode';
  if (new Set(regions).size !== size) return `has ${new Set(regions).size} pens`;
  const puzzle = createPuzzle({ id: 'check', name: '', size, quota, regions });
  if (solve(puzzle, 2).count !== 1) return 'not exactly one solution';
  const grade = difficultyOf(analysePuzzle(puzzle), quota);
  if (grade !== difficulty) return `graded ${grade}, expected ${difficulty}`;
  return null; // Decoding numbers connected areas, so pen count == size means connected (or joined) pens
}

// ---------------------------------------------------------------- combine ---

/** Per-list level limits from `--cap name=N,name=N` (default LEVELS_PER_LIST). */
const caps = new Map<string, number>();

/** The levels already in src/core/pool/ for one list, or null before the first run. */
function shippedLevels(mode: Mode, size: number, difficulty: Difficulty): string[] | null {
  const file = join(OUT, `${mode}-${size}.ts`);
  if (!existsSync(file)) return null;
  const match = new RegExp(`${difficulty}:\\s*'([^']*)'`).exec(readFileSync(file, 'utf8'));
  if (!match) throw new Error(`${file}: no ${difficulty} list`);
  const width = codecOf(mode).length(size);
  const codes: string[] = [];
  for (let i = 0; i < match[1].length; i += width) codes.push(match[1].slice(i, i + width));
  return codes;
}

/** Builds the final lists. Returns the sources that must make more candidates, with how many levels are missing. */
function combine(write: boolean, partial = false): Map<string, number> {
  const short = new Map<string, number>();
  const files = new Map<string, Record<Difficulty, string>>();

  for (const bucket of BUCKETS) {
    const name = bucketName(bucket);
    const { mode, size, difficulty } = bucket;
    const quota = MODES[mode].quota;
    const { encode, decode } = codecOf(mode);
    const keyOf = (code: string) => canonicalKey(decode(code, size)!, size, encode);
    const seen = new Set<string>();
    const chosen: string[] = [];

    // 1. Levels already shipped keep their positions. On the first run these
    //    are the earlier 30-level packs' levels of this difficulty (positions 1–10).
    const shipped = shippedLevels(mode, size, difficulty);
    if (shipped) chosen.push(...shipped);
    else {
      for (const [digits, code] of LEGACY_PACK_DATA[`${mode}-${size}`] ?? []) {
        if (code === difficulty[0]) chosen.push(encode([...digits].map(Number), size));
      }
    }
    for (const code of chosen) seen.add(keyOf(code));
    const fixed = chosen.length;
    const target = Math.max(fixed, caps.get(name) ?? LEVELS_PER_LIST);

    // 2. New candidates in generation order, without duplicates.
    const dir = join(WORK, sourceOf(bucket));
    const candidates: Candidate[] = existsSync(dir)
      ? readdirSync(dir)
          .sort()
          .flatMap((file) =>
            readFileSync(join(dir, file), 'utf8')
              .split('\n')
              .filter(Boolean)
              .map((line) => JSON.parse(line) as Candidate),
          )
          .filter((candidate) => (candidate.difficulty ?? difficulty) === difficulty)
      : [];
    const fresh: Candidate[] = [];
    for (const candidate of candidates) {
      if (fixed + fresh.length >= target) break;
      const key = keyOf(candidate.code);
      if (seen.has(key)) continue;
      seen.add(key);
      fresh.push(candidate);
    }
    const missing = target - fixed - fresh.length;
    if (missing > 0) {
      short.set(sourceOf(bucket), Math.max(missing, short.get(sourceOf(bucket)) ?? 0));
      console.log(`${name}: ${fixed + fresh.length}/${target} (${candidates.length} candidates)`);
      if (!partial) continue;
    }

    // 3. Append the new ones, from least to most effort (stable on k).
    fresh.sort((a, b) => a.effort - b.effort || a.k - b.k);
    chosen.push(...fresh.map((c) => c.code));

    if (write) {
      for (const [i, code] of chosen.entries()) {
        const problem = check(code, mode, size, quota, difficulty);
        if (problem) throw new Error(`${name} #${i + 1}: ${problem}`);
      }
      const entry = files.get(`${mode}-${size}`) ?? ({} as Record<Difficulty, string>);
      entry[difficulty] = chosen.join('');
      files.set(`${mode}-${size}`, entry);
      console.log(`${name}: ${chosen.length} levels validated (${chosen.length - fixed} new)`);
    }
  }

  if (write && (partial || short.size === 0)) {
    mkdirSync(OUT, { recursive: true });
    for (const [key, lists] of files) {
      const [mode, size] = [key.split('-')[0] as Mode, Number(key.split('-')[1])];
      const ident = key.replace('-', '');
      writeFileSync(
        join(OUT, `${key}.ts`),
        `// Generated by scripts/generate-pool.ts. Do not edit by hand.\n` +
          `// Up to ${LEVELS_PER_LIST} levels per difficulty, ${codecOf(mode).length(size)} characters each (see core/codec.ts).\n\n` +
          `export const ${ident} = {\n` +
          DIFFICULTIES.map((d) => `  ${d}:\n    '${lists[d]}',`).join('\n') +
          `\n} as const;\n`,
      );
    }
    // Every list, also those that --only left out.
    const keys = MODE_LIST.flatMap((mode) =>
      [...MODES[mode].retiredSizes, ...MODES[mode].packSizes].map((size) => `${mode}-${size}`),
    );
    writeFileSync(
      join(OUT, 'index.ts'),
      `// Generated by scripts/generate-pool.ts. Do not edit by hand.\n` +
        keys.map((key) => `import { ${key.replace('-', '')} } from './${key}';`).join('\n') +
        `\n\n/** Encoded level lists by "<mode>-<size>", then difficulty. */\n` +
        `export const POOL: Readonly<Record<string, Readonly<Record<'easy' | 'medium' | 'hard', string>>>> = {\n` +
        keys.map((key) => `  '${key}': ${key.replace('-', '')},`).join('\n') +
        `\n};\n\nexport const LEVELS_PER_LIST = ${LEVELS_PER_LIST};\n`,
    );
    console.log(`Wrote ${files.size} files to src/core/pool/`);
  }
  return short;
}

// ----------------------------------------------------------------- driver ---

function runWorkers(jobs: [string, number, number][]): Promise<void> {
  const parallel = Math.max(1, cpus().length - 1);
  let next = 0;
  let done = 0;
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const launch = () => {
      if (next >= jobs.length) return;
      const [name, from, to] = jobs[next++];
      const child = spawn(process.execPath, [...process.execArgv, __filename, 'batch', name, String(from), String(to)], {
        stdio: 'inherit',
      });
      child.on('exit', (code) => {
        if (code !== 0) return reject(new Error(`batch ${name} ${from} failed`));
        done++;
        const minutes = ((Date.now() - started) / 60000).toFixed(1);
        console.log(`[${done}/${jobs.length}] ${name} ${from}-${to} (${minutes} min)`);
        if (done === jobs.length) resolve();
        else launch();
      });
    };
    if (jobs.length === 0) return resolve();
    for (let i = 0; i < parallel; i++) launch();
  });
}

/** Rough relative cost, so the slowest buckets start first. */
const cost = (name: string) => {
  const [mode, size, difficulty] = name.split('-');
  return (mode === 'twins' ? 20 : 1) * Number(size) ** 4 * (difficulty === 'hard' ? 3 : 1);
};

async function main() {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'batch') return runBatch(args[0], Number(args[1]), Number(args[2]));
  const argv = process.argv.slice(2);
  const capArg = argv[argv.indexOf('--cap') + 1];
  if (argv.includes('--cap') && capArg) {
    for (const part of capArg.split(',')) {
      const [name, n] = part.split('=');
      if (!BUCKETS.some((b) => bucketName(b) === name) || !(Number(n) > 0)) throw new Error(`bad --cap ${part}`);
      caps.set(name, Math.min(LEVELS_PER_LIST, Number(n)));
    }
  }
  if (command === 'combine') {
    combine(true, true);
    return;
  }

  // Generate until every bucket has enough distinct levels, then write.
  let short = combine(false);
  for (let round = 0; short.size > 0 && round < 20; round++) {
    const jobs: [string, number, number][] = [];
    for (const [name, missing] of short) {
      const dir = join(WORK, name);
      const done = new Set(existsSync(dir) ? readdirSync(dir).map((file) => Number.parseInt(file, 10)) : []);
      // Ask for ~15% more than missing to cover duplicates and off-target puzzles.
      // Fills gaps first (batches interrupted earlier), then continues after the last one.
      // In a shared source only some candidates have the missing difficulty (about 7% are hard).
      let wanted = Math.ceil((missing * (name.endsWith('-any') ? 15 : 1.15)) / BATCH);
      for (let from = 0; wanted > 0; from += BATCH) {
        if (done.has(from)) continue;
        jobs.push([name, from, from + BATCH]);
        wanted--;
      }
    }
    jobs.sort((a, b) => cost(b[0]) - cost(a[0]));
    console.log(`Round ${round + 1}: ${jobs.length} batches`);
    await runWorkers(jobs);
    short = combine(false);
  }
  if (short.size > 0) console.warn(`Still short (written anyway): ${[...short.keys()].join(', ')}`);
  combine(true, true);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
