import type { CellIndex, Difficulty, Puzzle } from './types';

/** Cell status used by the grader and by explained hints (core/explain.ts). */
export const UNKNOWN = 0;
export const PORCUPINE = 1;
export const EMPTY = 2;

/** Largest group set the pigeonhole rule considers (e.g. 3 pens inside 3 rows). */
const MAX_PIGEONHOLE_SET = 3;

export interface GradeReport {
  /** Whether logic alone (no guessing) solved it. */
  readonly solved: boolean;
  /** Rounds that needed the one-step "no room left" test. */
  readonly shallowSteps: number;
  /** Rounds that needed the pigeonhole rule. */
  readonly pigeonholeSteps: number;
  /** Rounds that needed a chain of hypothetical deductions. */
  readonly chainSteps: number;
}

/**
 * Difficulty from the reasoning a person needs. The techniques, simplest first:
 *
 * - direct deductions (neighbours, full groups, forced cells)
 * - shallow: "a porcupine here would directly leave no room there"
 * - pigeonhole: N pens squeezed into N rows use those rows up
 * - chain: follow a hypothetical porcupine (or gap) through several
 *   deductions to a contradiction
 *
 * Twins puzzles almost always need chains, so each mode has its own scale,
 * calibrated on generated puzzles so all three levels occur in practice:
 *
 * Classic: easy   = at most 2 shallow steps, nothing harder
 *          medium = some pigeonhole or more shallow steps
 *          hard   = a chain, repeated pigeonholes, or many shallow steps
 * Twins:   easy ≤ 1 chain step, medium 2–3, hard ≥ 4
 *
 * Returns null when logic alone can't finish (it would need guessing); the
 * generator rejects those puzzles as unfair.
 */
export function gradePuzzle(puzzle: Puzzle): Difficulty | null {
  return difficultyOf(analysePuzzle(puzzle), puzzle.quota);
}

export function difficultyOf(report: GradeReport, quota: number): Difficulty | null {
  if (!report.solved) return null;
  const { shallowSteps, pigeonholeSteps, chainSteps } = report;
  if (quota === 2) {
    if (chainSteps >= 4) return 'hard';
    if (chainSteps >= 2) return 'medium';
    return 'easy';
  }
  if (chainSteps > 0 || pigeonholeSteps >= 2 || shallowSteps >= 5) return 'hard';
  if (pigeonholeSteps > 0 || shallowSteps >= 3) return 'medium';
  return 'easy';
}

/**
 * Solves like a person would, always using the simplest technique that makes
 * progress, and counts how often each kind of reasoning was needed.
 */
export function analysePuzzle(puzzle: Puzzle): GradeReport {
  const ctx = createGradingContext(puzzle);
  const status = new Uint8Array(puzzle.cellCount);
  let shallowSteps = 0;
  let pigeonholeSteps = 0;
  let chainSteps = 0;
  const report = (solved: boolean): GradeReport => ({ solved, shallowSteps, pigeonholeSteps, chainSteps });

  for (;;) {
    if (!propagate(ctx, status, true)) return report(false);
    if (isComplete(ctx, status)) return report(true);
    if (lookahead(ctx, status, false)) {
      shallowSteps++;
    } else if (pigeonhole(ctx, status)) {
      pigeonholeSteps++;
    } else if (lookahead(ctx, status, true)) {
      chainSteps++;
    } else {
      return report(false);
    }
  }
}

export interface GradingContext {
  readonly quota: number;
  readonly cellCount: number;
  /** All groups: rows, then columns, then regions. */
  readonly groups: readonly (readonly CellIndex[])[];
  /** The same groups split by kind, for the pigeonhole rule. */
  readonly kinds: readonly (readonly (readonly CellIndex[])[])[];
  /** For each kind, the group index (within that kind) of every cell. */
  readonly groupOf: readonly (readonly number[])[];
  /** Cells touching each cell (up to 8). */
  readonly neighbours: readonly (readonly CellIndex[])[];
}

export function createGradingContext(puzzle: Puzzle): GradingContext {
  const { size, cellCount, rowOf, colOf, regionOf } = puzzle;
  const rows: CellIndex[][] = Array.from({ length: size }, () => []);
  const cols: CellIndex[][] = Array.from({ length: size }, () => []);
  const regions: CellIndex[][] = Array.from({ length: size }, () => []);
  const neighbours: CellIndex[][] = [];
  for (let cell = 0; cell < cellCount; cell++) {
    rows[rowOf[cell]].push(cell);
    cols[colOf[cell]].push(cell);
    regions[regionOf[cell]].push(cell);
    const around: CellIndex[] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = rowOf[cell] + dr;
        const c = colOf[cell] + dc;
        if ((dr !== 0 || dc !== 0) && r >= 0 && c >= 0 && r < size && c < size) {
          around.push(r * size + c);
        }
      }
    }
    neighbours.push(around);
  }
  return {
    quota: puzzle.quota,
    cellCount,
    groups: [...rows, ...cols, ...regions],
    kinds: [rows, cols, regions],
    groupOf: [rowOf, colOf, regionOf],
    neighbours,
  };
}

/**
 * Applies direct deductions until nothing changes. Mutates `status`.
 * With `fill`, groups that need all their remaining open cells get them.
 * Returns false on a contradiction.
 */
export function propagate(ctx: GradingContext, status: Uint8Array, fill: boolean): boolean {
  const { quota, groups, neighbours, cellCount } = ctx;
  let changed = true;
  while (changed) {
    changed = false;
    for (let cell = 0; cell < cellCount; cell++) {
      if (status[cell] !== PORCUPINE) continue;
      for (const n of neighbours[cell]) {
        if (status[n] === PORCUPINE) return false;
        if (status[n] === UNKNOWN) {
          status[n] = EMPTY;
          changed = true;
        }
      }
    }
    for (const group of groups) {
      let placed = 0;
      let open = 0;
      for (const cell of group) {
        if (status[cell] === PORCUPINE) placed++;
        else if (status[cell] === UNKNOWN) open++;
      }
      if (placed > quota || placed + open < quota) return false;
      if (open === 0) continue;
      if (placed === quota) {
        for (const cell of group) if (status[cell] === UNKNOWN) status[cell] = EMPTY;
        changed = true;
      } else if (fill && placed + open === quota) {
        for (const cell of group) if (status[cell] === UNKNOWN) status[cell] = PORCUPINE;
        changed = true;
      }
    }
  }
  return true;
}

/**
 * Hypothesis testing. For every open cell, try a porcupine there; if that leads
 * to a contradiction, the cell must stay empty. With `chain`, consequences are
 * followed through a whole chain of deductions, and the opposite is tried too
 * (leaving the cell empty breaks something, so it must hold a porcupine).
 * Returns true if anything was decided.
 */
function lookahead(ctx: GradingContext, status: Uint8Array, chain: boolean): boolean {
  let progress = false;
  const trial = new Uint8Array(status.length);
  for (let cell = 0; cell < ctx.cellCount; cell++) {
    if (status[cell] !== UNKNOWN) continue;
    trial.set(status);
    trial[cell] = PORCUPINE;
    if (!propagate(ctx, trial, chain)) {
      status[cell] = EMPTY;
      progress = true;
      continue;
    }
    if (chain) {
      trial.set(status);
      trial[cell] = EMPTY;
      if (!propagate(ctx, trial, true)) {
        status[cell] = PORCUPINE;
        progress = true;
      }
    }
  }
  return progress;
}

/**
 * Pigeonhole rule. Take a set of groups of one kind (say, 2 pens) whose open
 * cells all lie inside an equally needy set of groups of another kind (say, 2
 * rows). Everything those rows still need must come from those pens, so every
 * other open cell in the rows is ruled out. Checks every pairing of kinds
 * (pens in rows, rows in pens, columns in pens, …) for sets of up to
 * MAX_PIGEONHOLE_SET groups. Returns true if anything was ruled out.
 */
function pigeonhole(ctx: GradingContext, status: Uint8Array): boolean {
  const { quota, kinds, groupOf } = ctx;

  const needOf = (group: readonly CellIndex[]): number => {
    let placed = 0;
    for (const cell of group) if (status[cell] === PORCUPINE) placed++;
    return quota - placed;
  };

  for (let a = 0; a < kinds.length; a++) {
    const inner = kinds[a];
    const innerNeed = inner.map(needOf);
    const open = inner.map((group) => group.filter((cell) => status[cell] === UNKNOWN));
    const candidates = inner.map((_, i) => i).filter((i) => innerNeed[i] > 0);

    for (let b = 0; b < kinds.length; b++) {
      if (a === b) continue;
      const outer = kinds[b];
      const outerGroupOf = groupOf[b];
      let progress = false;

      const visit = (start: number, chosen: number[]): void => {
        if (chosen.length > 0) {
          const touched = new Set<number>();
          let need = 0;
          for (const i of chosen) {
            need += innerNeed[i];
            for (const cell of open[i]) touched.add(outerGroupOf[cell]);
          }
          if (touched.size <= chosen.length) {
            let outerNeed = 0;
            for (const g of touched) outerNeed += needOf(outer[g]);
            if (need === outerNeed) {
              const inside = new Set(chosen.flatMap((i) => open[i]));
              for (const g of touched) {
                for (const cell of outer[g]) {
                  if (status[cell] === UNKNOWN && !inside.has(cell)) {
                    status[cell] = EMPTY;
                    progress = true;
                  }
                }
              }
            }
          }
        }
        if (chosen.length === MAX_PIGEONHOLE_SET) return;
        for (let k = start; k < candidates.length; k++) {
          chosen.push(candidates[k]);
          visit(k + 1, chosen);
          chosen.pop();
        }
      };

      visit(0, []);
      if (progress) return true;
    }
  }
  return false;
}

function isComplete(ctx: GradingContext, status: Uint8Array): boolean {
  for (const group of ctx.groups) {
    let placed = 0;
    for (const cell of group) if (status[cell] === PORCUPINE) placed++;
    if (placed !== ctx.quota) return false;
  }
  return true;
}
