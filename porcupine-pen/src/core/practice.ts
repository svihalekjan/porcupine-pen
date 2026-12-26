import { lessonById, TRICK_IDS, type LessonStep, type TrickId } from './academy';
import { excludedCells } from './assist';
import { explainNextStep, groupCells, type GroupRef } from './explain';
import { solveFast } from './fastSolver';
import { resolveLevel } from './levelRegistry';
import { DRILLS } from './pool/drills';
import { createPuzzle } from './puzzle';
import type { Board, CellIndex, CellState, Puzzle } from './types';

/**
 * Practice for the tricks a player needs hints for: five positions from real
 * levels per round, played like a lesson. The positions are bundled
 * (`pool/drills.ts`); question and answer are worked out from the position.
 */

/** Positions in a round. */
export const ROUND_SIZE = 5;
/** Hints about one trick after which practice is offered. */
export const HINTS_TO_SUGGEST = 3;
/** This many positions without help move a trick up a level. */
const CLEAN_TO_RISE = 4;
/** The first positions of a round show where to look; in the others that's the question. */
const SHOWN_STEPS = 2;

/** How well a trick is known. It never goes down. */
export const TRICK_LEVELS = ['Rookie', 'Regular', 'Sharp', 'Legend'] as const;
export const TOP_LEVEL = TRICK_LEVELS.length - 1;

export interface TrickRecord {
  /** Hints about it since it was practised last. */
  readonly hints: number;
  /** Rounds finished, which also decides what positions come next. */
  readonly rounds: number;
  /** Index into `TRICK_LEVELS`. */
  readonly level: number;
}

export type TrickLog = Readonly<Partial<Record<TrickId, TrickRecord>>>;

const NEW_TRICK: TrickRecord = { hints: 0, rounds: 0, level: 0 };

export function trickRecord(log: TrickLog, trick: TrickId): TrickRecord {
  return log[trick] ?? NEW_TRICK;
}

export function isTrickId(id: unknown): id is TrickId {
  return TRICK_IDS.some((trick) => trick === id);
}

export function trickTitle(trick: TrickId): string {
  return lessonById(trick)?.title ?? '';
}

export function withHintCounted(log: TrickLog, trick: TrickId): TrickLog {
  const record = trickRecord(log, trick);
  return { ...log, [trick]: { ...record, hints: record.hints + 1 } };
}

export function withRoundPractised(log: TrickLog, trick: TrickId, clean: number): TrickLog {
  const { rounds, level } = trickRecord(log, trick);
  const risen = clean >= CLEAN_TO_RISE ? Math.min(level + 1, TOP_LEVEL) : level;
  return { ...log, [trick]: { hints: 0, rounds: rounds + 1, level: risen } };
}

/** The trick to practise next: the one that needed the most hints, once that's enough of them. */
export function suggestedTrick(log: TrickLog): TrickId | null {
  let best: TrickId | null = null;
  for (const trick of TRICK_IDS) {
    const { hints } = trickRecord(log, trick);
    if (hints >= HINTS_TO_SUGGEST && (!best || hints > trickRecord(log, best).hints)) best = trick;
  }
  return best;
}

/** Reads saved records; anything odd is left out. */
export function parseTricks(value: unknown): TrickLog {
  if (typeof value !== 'object' || value === null) return {};
  const saved = value as Record<string, unknown>;
  const count = (n: unknown, max = Number.MAX_SAFE_INTEGER) =>
    typeof n === 'number' && n > 0 ? Math.min(Math.floor(n), max) : 0;
  return Object.fromEntries(
    TRICK_IDS.flatMap((trick) => {
      const item = saved[trick];
      if (typeof item !== 'object' || item === null) return [];
      const { hints, rounds, level } = item as Record<string, unknown>;
      return [[trick, { hints: count(hints), rounds: count(rounds), level: count(level, TOP_LEVEL) }]];
    }),
  );
}

// --- Positions ---------------------------------------------------------------

const CELLS: Readonly<Record<string, CellState>> = { '.': 'empty', x: 'marked', p: 'porcupine' };

export interface Drill {
  readonly levelId: string;
  readonly board: Board;
}

/** Reads a bundled position: the level id and the board, one character per cell. */
export function parseDrill(text: string): Drill {
  const [levelId, cells] = text.split(' ');
  return { levelId, board: [...cells].map((cell) => CELLS[cell]) };
}

/** Cells that can still take a loner as far as the board shows. */
export function openCells(puzzle: Puzzle, board: Board): CellIndex[] {
  const excluded = excludedCells(puzzle, board);
  return board.flatMap((state, cell) => (state === 'empty' && !excluded.has(cell) ? [cell] : []));
}

/** Every open cell where a loner would leave `group` without any room (boards with one loner per group). */
export function blockersOf(puzzle: Puzzle, board: Board, group: GroupRef): CellIndex[] {
  const inside = new Set(groupCells(puzzle, group));
  return openCells(puzzle, board).filter((cell) => {
    if (inside.has(cell)) return false;
    const trial = board.map((state, i) => (i === cell ? 'porcupine' : state));
    return !openCells(puzzle, trial).some((open) => inside.has(open));
  });
}

/** A turf with two open cells left: one is right, the other is what a Follow-through rules out. */
export function chainChoice(puzzle: Puzzle, board: Board): { readonly turf: GroupRef; readonly wrong: CellIndex } | null {
  const solution = solveFast(puzzle, 1).solutions.at(0);
  if (!solution) return null;
  const open = openCells(puzzle, board);
  for (let index = 0; index < puzzle.size; index++) {
    const inside = open.filter((cell) => puzzle.regionOf[cell] === index);
    const wrong = inside.filter((cell) => !solution.includes(cell));
    if (inside.length === 2 && wrong.length === 1) return { turf: { kind: 'pen', index }, wrong: wrong[0] };
  }
  return null;
}

const NUMBER = ['no', 'one', 'two', 'three'];

/** "The highlighted turf", "The three highlighted rows". */
function highlighted(groups: readonly GroupRef[]): string {
  const kind = groups[0].kind === 'pen' ? 'turf' : groups[0].kind;
  return groups.length === 1 ? `the highlighted ${kind}` : `the ${NUMBER[groups.length]} highlighted ${kind}s`;
}

/** "the same row", "the same three columns". */
function sameLines(groups: readonly GroupRef[]): string {
  const kind = groups[0].kind === 'pen' ? 'turf' : groups[0].kind;
  return groups.length === 1 ? `a single ${kind}` : `the same ${NUMBER[groups.length]} ${kind}s`;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Question = Pick<LessonStep, 'action' | 'focus' | 'targets' | 'nudge' | 'done'> & {
  /** Asked while the place to look is shown. */
  readonly shown: string;
  /** Asked when finding the place is part of the question. */
  readonly search: string;
};

function questionOf(puzzle: Puzzle, board: Board, trick: TrickId): Question | null {
  const step = trick === 'follow-through' ? null : explainNextStep(puzzle, board);
  if (step?.kind === 'forced') {
    const where = highlighted([step.group]);
    return {
      action: 'place',
      focus: [step.group],
      targets: step.targets,
      shown: `${capitalize(where)} has one spot left. Place its loner.`,
      search: 'Somewhere there is only one spot left. Place the loner that has to go there.',
      nudge: `Look at ${where}. Only one of its cells is still free.`,
      done: 'That’s the one. Nowhere else to go.',
    };
  }
  if (step?.kind === 'wouldBlock') {
    const targets = blockersOf(puzzle, board, step.blocked);
    const where = highlighted([step.blocked]);
    const cells = targets.length === 1 ? 'Which cell' : `Which ${targets.length} cells`;
    return {
      action: 'cross',
      focus: [step.blocked],
      targets,
      shown: `${cells} would leave ${where} without any room? Cross ${targets.length === 1 ? 'it' : 'them'} out.`,
      search: `A loner in the wrong place would leave someone without room. ${cells} can you rule out that way?`,
      nudge: `Look at ${where} and its last free cells. What would wipe them all out?`,
      done: 'Right. A loner there would have left no room at all.',
    };
  }
  if (step?.kind === 'pigeonhole') {
    const { inner, outer, targets } = step;
    const many = inner.length > 1;
    const where = highlighted(inner);
    const fit = `${where} only ${many ? 'have' : 'has'} room in ${sameLines(outer)}`;
    return {
      action: 'cross',
      focus: inner,
      targets,
      shown: `${capitalize(fit)}. Cross out what that rules out.`,
      search: `There’s a ${many && inner.length > 2 ? 'Big takeover' : 'Takeover'} on this board. Find it, and cross out what it rules out.`,
      nudge: `${capitalize(fit)}. Nobody else fits there.`,
      done: `${many ? 'They take' : 'It takes'} all of that space, so everyone else stays out.`,
    };
  }
  const choice = chainChoice(puzzle, board);
  if (trick !== 'follow-through' || !choice) return null;
  const ask = 'The highlighted turf has two spots left. Follow each one through: with one of them, someone runs out of room. Cross that one out.';
  return {
    action: 'cross',
    focus: [choice.turf],
    targets: [choice.wrong],
    shown: ask,
    search: ask,
    nudge: 'Pretend there’s a loner on one of the two spots, and keep filling last spots. Does everyone still have room?',
    done: 'Exactly. That one leads to a dead end, so the other spot is the right one.',
  };
}

/** One position as a step to play, or null if the position doesn't ask for that trick. */
export function drillStep(trick: TrickId, { levelId, board }: Drill, shown: boolean): LessonStep | null {
  const level = resolveLevel(levelId);
  const question = level && questionOf(createPuzzle(level), board, trick);
  if (!question) return null;
  const { shown: guided, search, ...rest } = question;
  const cellsWith = (state: CellState) => board.flatMap((cell, i) => (cell === state ? [i] : []));
  return {
    ...rest,
    levelId,
    porcupines: cellsWith('porcupine'),
    marks: cellsWith('marked'),
    showAnswer: false,
    prompt: shown ? guided : search,
    // A Follow-through always shows its turf: the thinking is the hard part.
    ...(shown || trick === 'follow-through' ? {} : { searchFirst: true as const }),
  };
}

/** The positions of a player's next round: new ones every time, until all have been played. */
export function practiceRound(trick: TrickId, rounds: number): readonly LessonStep[] {
  const drills = DRILLS[trick];
  const start = (rounds * ROUND_SIZE) % drills.length;
  return drills
    .slice(start, start + ROUND_SIZE)
    .flatMap((text, i) => drillStep(trick, parseDrill(text), i < SHOWN_STEPS) ?? []);
}
