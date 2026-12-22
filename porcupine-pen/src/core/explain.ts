import { excludedCells } from './assist';
import { createGradingContext, EMPTY, PORCUPINE, propagate, UNKNOWN, type GradingContext } from './grader';
import { porcupinesOf } from './puzzle';
import { solve } from './solver';
import type { Board, CellIndex, Puzzle } from './types';

/** A row, column or pen, for explaining where to look. */
export interface GroupRef {
  readonly kind: 'row' | 'column' | 'pen';
  readonly index: number;
}

/**
 * The next step a player can take, and why. Hints explain one of these first
 * (highlighting `focus` cells and outlining `targets`), then apply it on a
 * second tap.
 *
 * Steps are searched simplest first, mirroring how the grader rates
 * difficulty: forced cells, then "would leave no room", then pigeonhole,
 * then a chain of reasoning. Mistakes on the board are pointed out before any
 * of these.
 */
export type Explanation =
  /** A porcupine that isn't part of the solution. */
  | { readonly kind: 'wrongPorcupine'; readonly cell: CellIndex }
  /** An × on a cell that needs a porcupine. */
  | { readonly kind: 'wrongMark'; readonly cell: CellIndex }
  /** A group has exactly as many usable cells as porcupines it still needs. */
  | { readonly kind: 'forced'; readonly group: GroupRef; readonly targets: readonly CellIndex[] }
  /** A porcupine on `cell` would leave `blocked` without enough room. */
  | { readonly kind: 'wouldBlock'; readonly cell: CellIndex; readonly blocked: GroupRef }
  /** `inner` groups fit only inside the `outer` groups, so the rest of `outer` is empty. */
  | {
      readonly kind: 'pigeonhole';
      readonly inner: readonly GroupRef[];
      readonly outer: readonly GroupRef[];
      readonly targets: readonly CellIndex[];
    }
  /** Following a hypothetical through several steps leads to a contradiction. */
  | { readonly kind: 'chain'; readonly cell: CellIndex; readonly outcome: 'empty' | 'porcupine' }
  /** Fallback: a correct porcupine (only if no logical step is found). */
  | { readonly kind: 'reveal'; readonly cell: CellIndex }
  | { readonly kind: 'none' };

const KINDS: readonly GroupRef['kind'][] = ['row', 'column', 'pen'];
const MAX_PIGEONHOLE_SET = 3;

/** Cells belonging to a group. */
export function groupCells(puzzle: Puzzle, group: GroupRef): CellIndex[] {
  const lookup = group.kind === 'row' ? puzzle.rowOf : group.kind === 'column' ? puzzle.colOf : puzzle.regionOf;
  const cells: CellIndex[] = [];
  lookup.forEach((value, cell) => {
    if (value === group.index) cells.push(cell);
  });
  return cells;
}

/** Cells to highlight softly (where to look) for an explanation. */
export function focusCells(puzzle: Puzzle, explanation: Explanation): CellIndex[] {
  switch (explanation.kind) {
    case 'forced':
      return groupCells(puzzle, explanation.group);
    case 'wouldBlock':
      return groupCells(puzzle, explanation.blocked);
    case 'pigeonhole':
      return explanation.inner.flatMap((g) => groupCells(puzzle, g));
    default:
      return [];
  }
}

/** Cells the conclusion is about (outlined). */
export function targetCells(explanation: Explanation): readonly CellIndex[] {
  switch (explanation.kind) {
    case 'forced':
    case 'pigeonhole':
      return explanation.targets;
    case 'none':
      return [];
    default:
      return [explanation.cell];
  }
}

/** The board after carrying out an explained step. */
export function applyExplanation(board: Board, explanation: Explanation): Board {
  const next = [...board];
  switch (explanation.kind) {
    case 'wrongPorcupine':
    case 'wrongMark':
      next[explanation.cell] = 'empty';
      break;
    case 'forced':
      for (const cell of explanation.targets) next[cell] = 'porcupine';
      break;
    case 'wouldBlock':
      next[explanation.cell] = 'marked';
      break;
    case 'pigeonhole':
      for (const cell of explanation.targets) if (next[cell] === 'empty') next[cell] = 'marked';
      break;
    case 'chain':
      next[explanation.cell] = explanation.outcome === 'porcupine' ? 'porcupine' : 'marked';
      break;
    case 'reveal':
      next[explanation.cell] = 'porcupine';
      break;
    case 'none':
      return board;
  }
  return next;
}

/**
 * Finds the simplest useful next step for the board as the player sees it.
 *
 * What the player "knows": their porcupines and × marks (after mistakes are
 * ruled out, these are all correct), plus everything those porcupines rule out
 * directly (neighbours, full rows/columns/pens). Those direct consequences are
 * treated as known so hints don't keep asking to cross out obvious cells.
 */
export function explainNextStep(puzzle: Puzzle, board: Board): Explanation {
  const solution = solve(puzzle, 1).firstSolution;
  if (!solution) return { kind: 'none' };
  const inSolution = new Set(solution);

  const wrongPorcupine = porcupinesOf(board).find((cell) => !inSolution.has(cell));
  if (wrongPorcupine !== undefined) return { kind: 'wrongPorcupine', cell: wrongPorcupine };
  const wrongMark = solution.find((cell) => board[cell] === 'marked');
  if (wrongMark !== undefined) return { kind: 'wrongMark', cell: wrongMark };
  if (solution.every((cell) => board[cell] === 'porcupine')) return { kind: 'none' };

  const ctx = createGradingContext(puzzle);
  const status = new Uint8Array(puzzle.cellCount);
  board.forEach((state, cell) => {
    if (state === 'porcupine') status[cell] = PORCUPINE;
    else if (state === 'marked') status[cell] = EMPTY;
  });
  for (const cell of excludedCells(puzzle, board)) status[cell] = EMPTY;
  propagate(ctx, status, false);

  return (
    findForced(puzzle, ctx, status) ??
    findWouldBlock(puzzle, ctx, status) ??
    findPigeonhole(puzzle, ctx, status) ??
    findChain(ctx, status) ?? { kind: 'reveal', cell: solution.find((cell) => board[cell] !== 'porcupine')! }
  );
}

// --- Techniques ------------------------------------------------------------

interface GroupState {
  readonly placed: number;
  readonly open: CellIndex[];
}

function groupState(cells: readonly CellIndex[], status: Uint8Array): GroupState {
  let placed = 0;
  const open: CellIndex[] = [];
  for (const cell of cells) {
    if (status[cell] === PORCUPINE) placed++;
    else if (status[cell] === UNKNOWN) open.push(cell);
  }
  return { placed, open };
}

/** A group whose remaining usable cells are exactly the ones it needs. Pens first, then rows, then columns. */
function findForced(puzzle: Puzzle, ctx: GradingContext, status: Uint8Array): Explanation | null {
  const order: GroupRef['kind'][] = ['pen', 'row', 'column'];
  let best: { group: GroupRef; targets: CellIndex[] } | null = null;
  for (const kind of order) {
    const groups = ctx.kinds[KINDS.indexOf(kind)];
    groups.forEach((cells, index) => {
      const { placed, open } = groupState(cells, status);
      const need = ctx.quota - placed;
      if (need > 0 && open.length === need && (!best || open.length < best.targets.length)) {
        best = { group: { kind, index }, targets: open };
      }
    });
    if (best) break;
  }
  if (!best) return null;
  const { group, targets } = best as { group: GroupRef; targets: CellIndex[] };
  return { kind: 'forced', group, targets };
}

/** First group (pens, rows, columns) that can no longer reach its quota. */
function blockedGroup(ctx: GradingContext, status: Uint8Array): GroupRef | null {
  for (const kind of ['pen', 'row', 'column'] as const) {
    const groups = ctx.kinds[KINDS.indexOf(kind)];
    for (let index = 0; index < groups.length; index++) {
      const { placed, open } = groupState(groups[index], status);
      if (placed + open.length < ctx.quota || placed > ctx.quota) return { kind, index };
    }
  }
  return null;
}

/** A porcupine on this cell would directly leave some group without room. */
function findWouldBlock(_puzzle: Puzzle, ctx: GradingContext, status: Uint8Array): Explanation | null {
  const trial = new Uint8Array(status.length);
  for (let cell = 0; cell < ctx.cellCount; cell++) {
    if (status[cell] !== UNKNOWN) continue;
    trial.set(status);
    trial[cell] = PORCUPINE;
    // Direct consequences only: neighbours and groups that become full.
    for (const n of ctx.neighbours[cell]) if (trial[n] === UNKNOWN) trial[n] = EMPTY;
    for (const kindGroups of ctx.kinds) {
      for (const group of kindGroups) {
        if (!group.includes(cell)) continue;
        const { placed } = groupState(group, trial);
        if (placed >= ctx.quota) for (const c of group) if (trial[c] === UNKNOWN) trial[c] = EMPTY;
      }
    }
    const blocked = blockedGroup(ctx, trial);
    if (blocked) return { kind: 'wouldBlock', cell, blocked };
  }
  return null;
}

/** N groups of one kind whose open cells all lie inside N groups of another kind. */
function findPigeonhole(_puzzle: Puzzle, ctx: GradingContext, status: Uint8Array): Explanation | null {
  const { quota, kinds, groupOf } = ctx;
  // Pens inside rows/columns read most naturally, so try those pairings first.
  const pairings: [number, number][] = [
    [2, 0], [2, 1], [0, 2], [1, 2], [0, 1], [1, 0],
  ];
  for (const [a, b] of pairings) {
    const inner = kinds[a];
    const states = inner.map((cells) => groupState(cells, status));
    const candidates = inner.map((_, i) => i).filter((i) => quota - states[i].placed > 0);
    const outerKind = KINDS[b];
    let found: Explanation | null = null;

    const visit = (start: number, chosen: number[]): void => {
      if (found) return;
      if (chosen.length > 0) {
        const touched = new Set<number>();
        let need = 0;
        for (const i of chosen) {
          need += quota - states[i].placed;
          for (const cell of states[i].open) touched.add(groupOf[b][cell]);
        }
        if (touched.size <= chosen.length) {
          let outerNeed = 0;
          for (const g of touched) outerNeed += quota - groupState(kinds[b][g], status).placed;
          if (need === outerNeed) {
            const inside = new Set(chosen.flatMap((i) => states[i].open));
            const targets = [...touched].flatMap((g) =>
              kinds[b][g].filter((cell) => status[cell] === UNKNOWN && !inside.has(cell)),
            );
            if (targets.length > 0) {
              found = {
                kind: 'pigeonhole',
                inner: chosen.map((index) => ({ kind: KINDS[a], index })),
                outer: [...touched].sort((x, y) => x - y).map((index) => ({ kind: outerKind, index })),
                targets,
              };
              return;
            }
          }
        }
      }
      if (chosen.length === MAX_PIGEONHOLE_SET) return;
      for (let k = start; k < candidates.length && !found; k++) {
        chosen.push(candidates[k]);
        visit(k + 1, chosen);
        chosen.pop();
      }
    };
    visit(0, []);
    if (found) return found;
  }
  return null;
}

/** A hypothetical porcupine (or gap) that leads to a contradiction through a chain of deductions. */
function findChain(ctx: GradingContext, status: Uint8Array): Explanation | null {
  const trial = new Uint8Array(status.length);
  for (let cell = 0; cell < ctx.cellCount; cell++) {
    if (status[cell] !== UNKNOWN) continue;
    trial.set(status);
    trial[cell] = PORCUPINE;
    if (!propagate(ctx, trial, true)) return { kind: 'chain', cell, outcome: 'empty' };
  }
  for (let cell = 0; cell < ctx.cellCount; cell++) {
    if (status[cell] !== UNKNOWN) continue;
    trial.set(status);
    trial[cell] = EMPTY;
    if (!propagate(ctx, trial, true)) return { kind: 'chain', cell, outcome: 'porcupine' };
  }
  return null;
}
