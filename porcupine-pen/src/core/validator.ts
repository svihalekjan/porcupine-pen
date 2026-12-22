import { areAdjacent, porcupinesOf } from './puzzle';
import type { Board, CellIndex, Puzzle, RuleId, Violation } from './types';

/** Everything a rule needs to evaluate a board. */
export interface RuleContext {
  readonly puzzle: Puzzle;
  readonly porcupines: readonly CellIndex[];
}

/**
 * A rule is a pair of pure predicates:
 * - `findViolations` reports conflicts as soon as they appear (drives the red highlights).
 * - `isSatisfied` says whether the rule is fully met (drives win detection).
 *
 * New mechanics (fences, cacti, two porcupines per pen, …) become new `Rule`s
 * added to the list passed to `validate` / `isSolved`; nothing else changes.
 */
export interface Rule {
  readonly id: RuleId;
  findViolations(ctx: RuleContext): Violation[];
  isSatisfied(ctx: RuleContext): boolean;
}

/**
 * Builds an "exactly `quota` porcupines per group" rule, where `groupOf` maps a
 * cell to its row, column or region. Quota is 1 in Classic and 2 in Twins.
 */
function quotaPerGroup(id: RuleId, groupOf: (puzzle: Puzzle, cell: CellIndex) => number): Rule {
  const groupMembers = ({ puzzle, porcupines }: RuleContext): Map<number, CellIndex[]> => {
    const groups = new Map<number, CellIndex[]>();
    for (const cell of porcupines) {
      const key = groupOf(puzzle, cell);
      const members = groups.get(key);
      if (members) members.push(cell);
      else groups.set(key, [cell]);
    }
    return groups;
  };

  return {
    id,
    findViolations(ctx) {
      const violations: Violation[] = [];
      for (const cells of groupMembers(ctx).values()) {
        if (cells.length > ctx.puzzle.quota) violations.push({ rule: id, cells });
      }
      return violations;
    },
    isSatisfied(ctx) {
      const groups = groupMembers(ctx);
      // Rows, columns and regions each number exactly `size`.
      if (groups.size !== ctx.puzzle.size) return false;
      for (const cells of groups.values()) {
        if (cells.length !== ctx.puzzle.quota) return false;
      }
      return true;
    },
  };
}

export const checkRowConstraint = quotaPerGroup('row', (p, cell) => p.rowOf[cell]);
export const checkColumnConstraint = quotaPerGroup('column', (p, cell) => p.colOf[cell]);
export const checkRegionConstraint = quotaPerGroup('region', (p, cell) => p.regionOf[cell]);

/** No two porcupines may touch, including diagonally (the "quill" rule). */
export const checkAdjacencyConstraint: Rule = {
  id: 'adjacency',
  findViolations({ puzzle, porcupines }) {
    const violations: Violation[] = [];
    for (let i = 0; i < porcupines.length; i++) {
      for (let j = i + 1; j < porcupines.length; j++) {
        if (areAdjacent(puzzle, porcupines[i], porcupines[j])) {
          violations.push({ rule: 'adjacency', cells: [porcupines[i], porcupines[j]] });
        }
      }
    }
    return violations;
  },
  isSatisfied(ctx) {
    return this.findViolations(ctx).length === 0;
  },
};

export const DEFAULT_RULES: readonly Rule[] = [
  checkRowConstraint,
  checkColumnConstraint,
  checkRegionConstraint,
  checkAdjacencyConstraint,
];

/** All current rule violations on the board. */
export function validate(
  puzzle: Puzzle,
  board: Board,
  rules: readonly Rule[] = DEFAULT_RULES,
): Violation[] {
  const ctx: RuleContext = { puzzle, porcupines: porcupinesOf(board) };
  return rules.flatMap((rule) => rule.findViolations(ctx));
}

/** Cells that should show the red conflict state. */
export function conflictCells(violations: readonly Violation[]): Set<CellIndex> {
  return new Set(violations.flatMap((v) => v.cells));
}

/** True when every rule is fully satisfied. Marks are ignored. */
export function isSolved(
  puzzle: Puzzle,
  board: Board,
  rules: readonly Rule[] = DEFAULT_RULES,
): boolean {
  const ctx: RuleContext = { puzzle, porcupines: porcupinesOf(board) };
  return rules.every((rule) => rule.isSatisfied(ctx));
}
