import { excludedCells } from './assist';
import type { GroupRef } from './explain';
import type { Board, CellIndex, Puzzle } from './types';

/**
 * Porcupine Academy: short interactive lessons, one per technique that hints
 * name (see `techniqueName`). Every step is a position on a small bundled level
 * plus the cells the player has to find. `tests/academy.test.ts` proves each
 * answer is right and complete, so change positions only together with the tests.
 */
export type LessonId = 'last-spot' | 'no-room' | 'fence' | 'follow-through';

export interface LessonStep {
  /** Bundled level whose pens are used. */
  readonly levelId: string;
  /** Porcupines already on the board. */
  readonly porcupines: readonly CellIndex[];
  /** Rows, columns or pens to spotlight and outline. */
  readonly focus: readonly GroupRef[];
  /** Let the player search first: spotlight `focus` only after a wrong tap. */
  readonly searchFirst?: true;
  /** Outline the answer: the first steps show how it works. */
  readonly showAnswer: boolean;
  /**
   * What a correct tap does. `takeBack` ends a "what if": it removes the
   * step's porcupines and crosses out the tapped one.
   */
  readonly action: 'place' | 'cross' | 'takeBack';
  /** Every cell that answers the question. */
  readonly targets: readonly CellIndex[];
  /** Part of a "what if", so the porcupines may be wrong on purpose. */
  readonly whatIf?: true;
  readonly prompt: string;
  /** Said after a wrong tap. */
  readonly nudge: string;
  /** Said once everything is found. */
  readonly done: string;
}

export interface Lesson {
  readonly id: LessonId;
  readonly title: string;
  readonly summary: string;
  readonly steps: readonly LessonStep[];
}

const pen = (index: number): GroupRef => ({ kind: 'pen', index });
const row = (index: number): GroupRef => ({ kind: 'row', index });
const column = (index: number): GroupRef => ({ kind: 'column', index });

export const LESSONS: readonly Lesson[] = [
  {
    id: 'last-spot',
    title: 'Last spot',
    summary: 'Only one place left? That’s where it goes.',
    steps: [
      {
        levelId: 'classic-5-medium-340',
        porcupines: [12],
        focus: [pen(3)],
        showAnswer: true,
        action: 'place',
        targets: [23],
        prompt:
          'The small × show where no porcupine can go any more. The highlighted pen has one open cell left, and every pen needs a porcupine. Tap it!',
        nudge: 'Look for the outlined cell.',
        done: 'That’s a Last spot. No guessing needed: there was nowhere else to go.',
      },
      {
        levelId: 'classic-5-easy-5',
        porcupines: [2],
        focus: [row(1)],
        showAnswer: false,
        action: 'place',
        targets: [5],
        prompt: 'It works for rows too. Where does the porcupine go in the highlighted row?',
        nudge: 'Find the cell without a × in the highlighted row.',
        done: 'Right! Rows, columns and pens all need their porcupine.',
      },
      {
        levelId: 'classic-5-easy-4',
        porcupines: [19],
        focus: [column(3)],
        searchFirst: true,
        showAnswer: false,
        action: 'place',
        targets: [3],
        prompt: 'Now without help. One column has a single spot left. Can you find it?',
        nudge: 'Not there. Look at the highlighted column: only one cell has no ×.',
        done: 'Well spotted! After every porcupine you place, look for new last spots.',
      },
    ],
  },
  {
    id: 'no-room',
    title: 'No room',
    summary: 'Rule out cells that would leave a pen without space.',
    steps: [
      {
        levelId: 'classic-5-easy-4',
        porcupines: [],
        focus: [pen(0)],
        showAnswer: true,
        action: 'cross',
        targets: [6],
        prompt:
          'Porcupines can’t touch. One on the outlined cell would touch the whole highlighted pen and leave it without room. Tap to cross it out.',
        nudge: 'Look for the outlined cell.',
        done: 'You ruled out a cell on an empty board. Small pens are a great place to start.',
      },
      {
        levelId: 'classic-5-easy-9',
        porcupines: [],
        focus: [pen(4)],
        showAnswer: false,
        action: 'cross',
        targets: [18, 21],
        prompt: 'Your turn. Two cells would leave the highlighted pen without room. Cross out both.',
        nudge: 'With a porcupine there, the pen would still have a free cell. Look for cells that touch or line up with all of it.',
        done: 'Exactly. Touching a cell takes its room away, and so does sharing its row or column.',
      },
      {
        levelId: 'classic-5-easy-142',
        porcupines: [],
        focus: [pen(1)],
        showAnswer: false,
        action: 'cross',
        targets: [5, 7, 16, 21],
        prompt: 'A straight pen blocks even more. Find all four cells that would leave it without room.',
        nudge: 'The pen would still have a free cell. Try the cells beside its middle, and those in line with it.',
        done: 'All four! For straight pens, look right beside them and along their line.',
      },
    ],
  },
  {
    id: 'fence',
    title: 'Fence',
    summary: 'Two pens can fill up two rows on their own.',
    steps: [
      {
        levelId: 'classic-5-easy-175',
        porcupines: [],
        focus: [pen(0), pen(1)],
        showAnswer: true,
        action: 'cross',
        targets: [9],
        prompt:
          'These two pens lie completely in the top two rows. Their two porcupines fill both rows, so nothing else fits there. Cross out the outlined cell.',
        nudge: 'Look for the outlined cell.',
        done: 'That’s a Fence: two pens, two rows, no space for anyone else.',
      },
      {
        levelId: 'classic-5-easy-154',
        porcupines: [],
        focus: [pen(0), pen(2)],
        showAnswer: false,
        action: 'cross',
        targets: [21],
        prompt: 'Columns work the same way. The highlighted pens fill two columns. Which other cell in those columns must stay empty?',
        nudge: 'Look in the first two columns, for a cell outside the highlighted pens.',
        done: 'Yes! You don’t know yet where the two porcupines go, but you know where nobody else can.',
      },
      {
        levelId: 'classic-6-hard-267',
        porcupines: [],
        focus: [row(4), row(5)],
        showAnswer: false,
        action: 'cross',
        targets: [25, 26, 29, 32],
        prompt: 'Two pens lie completely in the highlighted rows and fill them. Cross out the cells there that belong to other pens.',
        nudge: 'Find the two pens that lie completely in the highlighted rows. The answers are the other cells in those rows.',
        done: 'Four cells gone at once! Fences are the key to many hard puzzles.',
      },
    ],
  },
  {
    id: 'follow-through',
    title: 'Follow-through',
    summary: 'Try it in your head and see what goes wrong.',
    steps: [
      {
        levelId: 'classic-5-easy-247',
        porcupines: [],
        focus: [],
        showAnswer: true,
        action: 'place',
        targets: [15],
        whatIf: true,
        prompt: 'Sometimes you have to ask “what if?”. Let’s pretend there’s a porcupine on the outlined cell. Tap it.',
        nudge: 'Look for the outlined cell.',
        done: 'We’re only pretending. Let’s see what it would lead to.',
      },
      {
        levelId: 'classic-5-easy-247',
        porcupines: [15],
        focus: [pen(0)],
        showAnswer: false,
        action: 'place',
        targets: [6],
        whatIf: true,
        prompt: 'If that were true, the highlighted pen would have only one spot left. Where?',
        nudge: 'Find the cell without a × in the highlighted pen.',
        done: 'So this porcupine would have to be here. Keep going…',
      },
      {
        levelId: 'classic-5-easy-247',
        porcupines: [15, 6],
        focus: [pen(1)],
        showAnswer: true,
        action: 'takeBack',
        targets: [15],
        whatIf: true,
        prompt: 'Oh no: now the highlighted pen has no room at all! Our first idea must be wrong. Tap the outlined porcupine to take it back.',
        nudge: 'Tap the outlined porcupine on the left edge.',
        done: 'It led to a dead end, so that cell must stay empty. That’s a Follow-through.',
      },
      {
        levelId: 'classic-5-medium-393',
        porcupines: [],
        focus: [],
        showAnswer: true,
        action: 'place',
        targets: [7],
        whatIf: true,
        prompt: 'Once more, with less help. What if there were a porcupine here?',
        nudge: 'Look for the outlined cell.',
        done: 'Now look closely at what it rules out.',
      },
      {
        levelId: 'classic-5-medium-393',
        porcupines: [7],
        focus: [pen(0)],
        showAnswer: false,
        action: 'place',
        targets: [0],
        whatIf: true,
        prompt: 'The highlighted pen now has a single spot left. Place its porcupine.',
        nudge: 'Find the cell without a × in the highlighted pen.',
        done: 'Right. And what does that do to the others?',
      },
      {
        levelId: 'classic-5-medium-393',
        porcupines: [7, 0],
        focus: [pen(2)],
        showAnswer: false,
        action: 'takeBack',
        targets: [7],
        whatIf: true,
        prompt: 'The highlighted pen has no room left at all. Which porcupine did we start with? Take it back.',
        nudge: 'The first porcupine was the one in the second row.',
        done: 'You followed it through to the end. Now you know all the tricks the hints use!',
      },
    ],
  },
];

export function lessonById(id: string): Lesson | null {
  return LESSONS.find((lesson) => lesson.id === id) ?? null;
}

/** After this many wrong taps the answer is outlined, so nobody gets stuck. */
export const MISSES_BEFORE_HELP = 2;

/** The player's progress within one step. */
export interface StepState {
  readonly found: readonly CellIndex[];
  readonly misses: number;
  /** What the last tap was, for feedback. */
  readonly lastTap: 'none' | 'right' | 'wrong' | 'ruledOut';
}

export const NEW_STEP: StepState = { found: [], misses: 0, lastTap: 'none' };

export function isStepDone(step: LessonStep, state: StepState): boolean {
  return state.found.length === step.targets.length;
}

/** The rows, columns or pens to highlight right now. */
export function stepFocus(step: LessonStep, state: StepState): readonly GroupRef[] {
  if (isStepDone(step, state) || (step.searchFirst && state.misses === 0)) return [];
  return step.focus;
}

/** What to do, in a few words. */
export function stepTask({ action, targets }: LessonStep): string {
  if (action === 'place') return 'Place a porcupine';
  if (action === 'takeBack') return 'Take back a porcupine';
  return targets.length === 1 ? 'Cross out 1 cell' : `Cross out ${targets.length} cells`;
}

/** The board to show: the step's position plus what the player found. */
export function stepBoard(puzzle: Puzzle, step: LessonStep, state: StepState): Board {
  const takenBack = step.action === 'takeBack' && isStepDone(step, state);
  const porcupines = new Set(takenBack ? [] : step.porcupines);
  return Array.from({ length: puzzle.cellCount }, (_, cell) => {
    if (state.found.includes(cell)) {
      if (step.action === 'place') return 'porcupine';
      return 'marked';
    }
    return porcupines.has(cell) ? 'porcupine' : 'empty';
  });
}

/** Handles a tap. Taps on a finished step, or on a cell already found, change nothing. */
export function tapStep(puzzle: Puzzle, step: LessonStep, state: StepState, cell: CellIndex): StepState {
  if (isStepDone(step, state) || state.found.includes(cell)) return state;
  if (step.targets.includes(cell)) return { ...state, found: [...state.found, cell], lastTap: 'right' };
  const ruledOut = excludedCells(puzzle, stepBoard(puzzle, step, state)).has(cell);
  return { ...state, misses: state.misses + 1, lastTap: ruledOut ? 'ruledOut' : 'wrong' };
}
