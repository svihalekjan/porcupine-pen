import { lessonForHint, type TrickId } from '../src/core/academy';
import { explainNextStep, groupCells, type GroupRef } from '../src/core/explain';
import { createGradingContext, EMPTY, PORCUPINE, propagate, UNKNOWN } from '../src/core/grader';
import { blockersOf, chainChoice, openCells } from '../src/core/practice';
import type { Board, CellIndex, Puzzle } from '../src/core/types';

const KINDS: readonly GroupRef['kind'][] = ['pen', 'row', 'column'];

/** Rows, columns and pens that still need their porcupine. */
function hungryGroups(puzzle: Puzzle, board: Board): { group: GroupRef; cells: CellIndex[]; open: CellIndex[] }[] {
  const open = new Set(openCells(puzzle, board));
  return KINDS.flatMap((kind) =>
    Array.from({ length: puzzle.size }, (_, index) => {
      const cells = groupCells(puzzle, { kind, index });
      return { group: { kind, index }, cells, open: cells.filter((cell) => open.has(cell)) };
    }),
  ).filter(({ cells }) => !cells.some((cell) => board[cell] === 'porcupine'));
}

/** What every Takeover on the board rules out (N groups that only have room in N groups of another kind), by N. */
function takeovers(puzzle: Puzzle, board: Board): { size: number; targets: CellIndex[] }[] {
  const groups = hungryGroups(puzzle, board);
  const found: { size: number; targets: CellIndex[] }[] = [];
  for (const inner of KINDS) {
    const candidates = groups.filter(({ group }) => group.kind === inner);
    for (const outer of KINDS) {
      if (outer === inner) continue;
      const others = groups.filter(({ group }) => group.kind === outer);
      const visit = (start: number, inside: Set<CellIndex>, size: number) => {
        if (size > 0) {
          const touched = others.filter(({ open }) => open.some((cell) => inside.has(cell)));
          const targets = touched.flatMap(({ open }) => open.filter((cell) => !inside.has(cell)));
          if (touched.length === size && targets.length > 0) found.push({ size, targets });
        }
        if (size === 3) return;
        for (let k = start; k < candidates.length; k++) visit(k + 1, new Set([...inside, ...candidates[k].open]), size + 1);
      };
      visit(0, new Set(), 0);
    }
  }
  return found;
}

/**
 * Whether a position is a fair question about `trick`: it's the simplest thing
 * to do there, and nothing else on the board can be found with the same trick.
 */
export function isFairDrill(trick: TrickId, puzzle: Puzzle, board: Board): boolean {
  const step = explainNextStep(puzzle, board);
  if (lessonForHint(step) !== trick) return false;
  switch (step.kind) {
    case 'forced':
      return hungryGroups(puzzle, board).every(({ open }) => open.length !== 1 || open[0] === step.targets[0]);
    case 'wouldBlock': {
      const answers = blockersOf(puzzle, board, step.blocked);
      return hungryGroups(puzzle, board).every(({ group }) =>
        blockersOf(puzzle, board, group).every((cell) => answers.includes(cell)),
      );
    }
    case 'pigeonhole':
      return takeovers(puzzle, board).every(
        ({ size, targets }) =>
          // The groups a small Takeover leaves over form a bigger one with the same answer; a big one must have no smaller.
          (trick === 'fence' || size === 3) && targets.every((cell) => step.targets.includes(cell)),
      );
    case 'chain': {
      const choice = chainChoice(puzzle, board);
      if (!choice) return false;
      const status = Uint8Array.from(board, (state) => (state === 'porcupine' ? PORCUPINE : state === 'marked' ? EMPTY : UNKNOWN));
      status[choice.wrong] = PORCUPINE;
      return !propagate(createGradingContext(puzzle), status, true);
    }
    default:
      return false;
  }
}
