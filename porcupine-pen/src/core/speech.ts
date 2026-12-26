import { tunnelsOf } from './burrows';
import { groupCells, type GroupRef } from './explain';
import type { Board, CellIndex, CellState, Puzzle } from './types';
import { validate } from './validator';

/**
 * What a screen reader says about the board: names for squares and pens, what a move changed,
 * and what is left in a row, column or pen. Pens are named by number, as colours say little here.
 */

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];

const STATE_NAME: Record<CellState, string> = { empty: 'Empty', marked: '×', porcupine: 'Hedgehog' };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function penName(pen: number): string {
  return `${ORDINALS[pen] ?? pen + 1} garden`;
}

function groupName({ kind, index }: GroupRef): string {
  return kind === 'pen' ? penName(index) : `${kind} ${index + 1}`;
}

function cellName(puzzle: Puzzle, cell: CellIndex): string {
  return `row ${puzzle.rowOf[cell] + 1}, column ${puzzle.colOf[cell] + 1}`;
}

/** The fixed part of every square's label: where it is and in which pen. */
export function cellLabels(puzzle: Puzzle): string[] {
  const split = new Set(tunnelsOf(puzzle).map(({ pen }) => pen));
  return puzzle.regionOf.map(
    (pen, cell) => `${capitalize(cellName(puzzle, cell))}, ${penName(pen)}${split.has(pen) ? ' with a tunnel' : ''}`,
  );
}

/** "columns 1 to 3 and 5", from 0-based positions in ascending order. */
function ranges(kind: 'row' | 'column', positions: readonly number[]): string {
  const runs: [number, number][] = [];
  for (const position of positions) {
    const last = runs.at(-1);
    if (last && last[1] === position - 1) last[1] = position;
    else runs.push([position, position]);
  }
  const parts = runs.map(([from, to]) => (from === to ? `${from + 1}` : `${from + 1} to ${to + 1}`));
  const joined = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
  return `${kind}${positions.length === 1 ? '' : 's'} ${joined}`;
}

/** Squares of a group, shortened: a pen's by row, a row's or column's by pen. */
function listCells(puzzle: Puzzle, { kind }: GroupRef, cells: readonly CellIndex[]): string {
  const bundles = new Map<number, CellIndex[]>();
  const bundleOf = kind === 'pen' ? puzzle.rowOf : puzzle.regionOf;
  for (const cell of cells) bundles.set(bundleOf[cell], [...(bundles.get(bundleOf[cell]) ?? []), cell]);
  return [...bundles]
    .map(([bundle, members]) => {
      if (kind === 'pen') return `row ${bundle + 1}, ${ranges('column', members.map((cell) => puzzle.colOf[cell]))}`;
      const along = kind === 'row' ? 'column' : 'row';
      const position = kind === 'row' ? puzzle.colOf : puzzle.rowOf;
      return `${ranges(along, members.map((cell) => position[cell]))} in the ${penName(bundle)}`;
    })
    .join('; ');
}

/** A row, column or pen read out: its hedgehogs and the squares still open. */
export function describeGroup(puzzle: Puzzle, board: Board, ruledOut: ReadonlySet<CellIndex>, group: GroupRef): string {
  const cells = groupCells(puzzle, group);
  const placed = cells.filter((cell) => board[cell] === 'porcupine');
  const open = cells.filter((cell) => board[cell] === 'empty' && !ruledOut.has(cell));
  return [
    `${capitalize(groupName(group))}, ${cells.length} ${cells.length === 1 ? 'square' : 'squares'}`,
    `${placed.length} of ${puzzle.quota} ${puzzle.quota === 1 ? 'hedgehog' : 'hedgehogs'}${placed.length > 0 ? `: ${listCells(puzzle, group, placed)}` : ''}`,
    open.length === 0 ? 'Nothing open' : `Open: ${listCells(puzzle, group, open)}`,
  ]
    .map((sentence) => `${sentence}.`)
    .join(' ');
}

/** What a hint or lesson shows by highlighting and outlining. */
export function describeMarks(puzzle: Puzzle, focus: readonly GroupRef[], targets: readonly CellIndex[]): string {
  return [
    focus.length > 0 ? `Highlighted: ${focus.map(groupName).join(', ')}.` : null,
    targets.length > 0 ? `Outlined: ${targets.map((cell) => cellName(puzzle, cell)).join('; ')}.` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

/** What changed on the board, with any new conflict. Null when nothing did. */
export function describeMove(puzzle: Puzzle, before: Board, after: Board): string | null {
  const changed = after.flatMap((state, cell) => (state === before[cell] ? [] : [cell]));
  if (changed.length === 0) return null;
  if (changed.length > 1) {
    return after.every((state) => state === 'empty') ? 'Board cleared.' : `${changed.length} squares changed.`;
  }
  const [cell] = changed;
  const place = `${STATE_NAME[after[cell]]}. ${capitalize(cellName(puzzle, cell))}.`;
  if (after[cell] !== 'porcupine') return place;
  const problems = validate(puzzle, after)
    .filter(({ cells }) => cells.includes(cell))
    .map(({ rule }) => {
      switch (rule) {
        case 'row':
          return `too many in ${groupName({ kind: 'row', index: puzzle.rowOf[cell] })}`;
        case 'column':
          return `too many in ${groupName({ kind: 'column', index: puzzle.colOf[cell] })}`;
        case 'region':
          return `too many in the ${penName(puzzle.regionOf[cell])}`;
        case 'adjacency':
          return 'touches another hedgehog';
      }
    });
  return problems.length === 0 ? place : `${place} Conflict: ${[...new Set(problems)].join(', ')}.`;
}
