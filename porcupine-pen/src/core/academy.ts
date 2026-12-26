import { excludedCells } from './assist';
import type { Explanation, GroupRef } from './explain';
import type { Board, CellIndex, Puzzle } from './types';

/**
 * Street School: short interactive lessons: the rules, one per technique that
 * hints name (see `techniqueName`), Plus One and Underpass. Every step is a position on a small bundled level
 * plus the cells the player has to find. `tests/academy.test.ts` proves each
 * answer is right and complete, so change positions only together with the tests.
 */
export type LessonId = 'basics' | 'last-spot' | 'no-room' | 'fence' | 'big-fence' | 'follow-through' | 'twins' | 'burrows';

export interface LessonStep {
  /** Bundled level whose pens are used. */
  readonly levelId: string;
  /** Porcupines already on the board. */
  readonly porcupines: readonly CellIndex[];
  /** Cells crossed out already. */
  readonly marks?: readonly CellIndex[];
  /** Don't show what the porcupines rule out, because that is the question (or the next one). */
  readonly hideMarks?: true;
  /** Rows, columns or pens to spotlight and outline. */
  readonly focus: readonly GroupRef[];
  /** Let the player search first: spotlight `focus` only after a wrong tap. */
  readonly searchFirst?: true;
  /** Outline the answer: the first steps show how it works. */
  readonly showAnswer: boolean;
  /** What a correct tap does. */
  readonly action: 'place' | 'cross';
  /** Every cell that answers the question. */
  readonly targets: readonly CellIndex[];
  /** Part of a "what if", so the porcupines may be wrong on purpose. */
  readonly whatIf?: true;
  readonly prompt: string;
  /** Said after a wrong tap. */
  readonly nudge: string;
  /** Highlighted once everything is found: the dead end of a "what if". */
  readonly doneFocus?: readonly GroupRef[];
  /** Said once everything is found. */
  readonly done: string;
}

export interface Lesson {
  readonly id: LessonId;
  readonly title: string;
  readonly summary: string;
  /** Said when the lesson is finished. */
  readonly outro: string;
  readonly steps: readonly LessonStep[];
}

const pen = (index: number): GroupRef => ({ kind: 'pen', index });
const row = (index: number): GroupRef => ({ kind: 'row', index });
const column = (index: number): GroupRef => ({ kind: 'column', index });

/** Lessons for the Graduate achievement. There are more by now, but goals never go up. */
export const LESSONS_TO_GRADUATE = 7;

export const LESSONS: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'The basics',
    summary: 'New here? Learn the rules by playing.',
    outro: 'Those are all the rules! Next, learn your first trick, or jump into a 5×5 puzzle.',
    steps: [
      {
        levelId: 'classic-5-easy-13',
        porcupines: [],
        focus: [pen(3)],
        showAnswer: true,
        // The next two steps are about crossing these out by hand.
        hideMarks: true,
        action: 'place',
        targets: [17],
        prompt: 'Each coloured area is a turf, and every turf needs one loner. The highlighted turf has just one cell. Tap it!',
        nudge: 'Look for the outlined cell.',
        done: 'Your first loner has their spot.',
      },
      {
        levelId: 'classic-5-easy-13',
        porcupines: [17],
        focus: [],
        showAnswer: true,
        hideMarks: true,
        action: 'cross',
        targets: [11, 12, 13, 16, 18, 21, 22, 23],
        prompt: 'Loners can’t stand company: they can’t touch, not even diagonally. Cross out all the cells around it. You can drag, too.',
        nudge: 'Cross out the outlined cells around the loner.',
        done: 'Now everyone has their space. A × means: no loner here.',
      },
      {
        levelId: 'classic-5-easy-13',
        porcupines: [17],
        marks: [11, 12, 13, 16, 18, 21, 22, 23],
        focus: [row(3), column(2)],
        showAnswer: false,
        hideMarks: true,
        action: 'cross',
        targets: [2, 7, 15, 19],
        prompt: 'Every row and every column gets just one loner as well. Cross out what is left of its row and column.',
        nudge: 'Look for cells without a × in the marked row and column.',
        done: 'One loner rules out a lot of cells!',
      },
      {
        levelId: 'classic-5-easy-13',
        porcupines: [1, 8, 10, 17],
        focus: [pen(4)],
        searchFirst: true,
        showAnswer: false,
        action: 'place',
        targets: [24],
        prompt: 'Almost done: one loner is missing. Where does it go?',
        nudge: 'Not there. The highlighted turf is still empty. Which cell has no ×?',
        done: 'Solved! One in every row, column and turf, and none of them touch.',
      },
    ],
  },
  {
    id: 'last-spot',
    title: 'Last spot',
    summary: 'Only one place left? That’s where it goes.',
    outro: 'In a puzzle, tap Hint when you’re stuck. The hint tells you when it’s time for “Last spot”.',
    steps: [
      {
        levelId: 'classic-5-medium-340',
        porcupines: [12],
        focus: [pen(3)],
        showAnswer: true,
        action: 'place',
        targets: [23],
        prompt:
          'The small × show where no loner can go any more. The highlighted turf has one open cell left, and every turf needs a loner. Tap it!',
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
        prompt: 'It works for rows too. Where does the loner go in the marked row?',
        nudge: 'Find the cell without a × in the marked row.',
        done: 'Right! Rows, columns and turfs all need their loner.',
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
        nudge: 'Not there. Look at the marked column: only one cell has no ×.',
        done: 'Well spotted! After every loner you place, look for new last spots.',
      },
    ],
  },
  {
    id: 'no-room',
    title: 'No room',
    summary: 'Rule out cells that would leave a turf without space.',
    outro: 'In a puzzle, tap Hint when you’re stuck. The hint tells you when it’s time for “No room”.',
    steps: [
      {
        levelId: 'classic-5-easy-4',
        porcupines: [],
        focus: [pen(0)],
        showAnswer: true,
        action: 'cross',
        targets: [6],
        prompt:
          'Loners can’t touch. One on the outlined cell would touch the whole highlighted turf and leave it without room. Tap to cross it out.',
        nudge: 'Look for the outlined cell.',
        done: 'You ruled out a cell on an empty board. Small turfs are a great place to start.',
      },
      {
        levelId: 'classic-5-easy-9',
        porcupines: [],
        focus: [pen(4)],
        showAnswer: false,
        action: 'cross',
        targets: [18, 21],
        prompt: 'Your turn. Two cells would leave the highlighted turf without room. Cross out both.',
        nudge: 'With a loner there, the turf would still have a free cell. Look for cells that touch or line up with all of it.',
        done: 'Exactly. Touching a cell takes its room away, and so does sharing its row or column.',
      },
      {
        levelId: 'classic-5-easy-142',
        porcupines: [],
        focus: [pen(1)],
        showAnswer: false,
        action: 'cross',
        targets: [5, 7, 16, 21],
        prompt: 'A straight turf blocks even more. Find all four cells that would leave it without room.',
        nudge: 'The turf would still have a free cell. Try the cells beside its middle, and those in line with it.',
        done: 'All four! For straight turfs, look right beside them and along their line.',
      },
    ],
  },
  {
    id: 'fence',
    title: 'Takeover',
    summary: 'Two turfs can fill up two rows on their own.',
    outro: 'In a puzzle, tap Hint when you’re stuck. The hint tells you when it’s time for “Takeover”.',
    steps: [
      {
        levelId: 'classic-5-easy-175',
        porcupines: [],
        focus: [pen(0), pen(1)],
        showAnswer: true,
        action: 'cross',
        targets: [9],
        prompt:
          'These two turfs lie completely in the top two rows. Their two loners fill both rows, so nothing else fits there. Cross out the outlined cell.',
        nudge: 'Look for the outlined cell.',
        done: 'That’s a Takeover: two turfs, two rows, no space for anyone else.',
      },
      {
        levelId: 'classic-5-easy-154',
        porcupines: [],
        focus: [pen(0), pen(2)],
        showAnswer: false,
        action: 'cross',
        targets: [21],
        prompt: 'Columns work the same way. The highlighted turfs fill two columns. Which other cell in those columns must stay empty?',
        nudge: 'Look in the first two columns, for a cell outside the highlighted turfs.',
        done: 'Yes! You don’t know yet where the two loners go, but you know where nobody else can.',
      },
      {
        levelId: 'classic-6-hard-267',
        porcupines: [],
        focus: [row(4), row(5)],
        showAnswer: false,
        action: 'cross',
        targets: [25, 26, 29, 32],
        prompt: 'Two turfs lie completely in the marked rows and fill them. Cross out the cells there that belong to other turfs.',
        nudge: 'Find the two turfs that lie completely in the marked rows. The answers are the other cells in those rows.',
        done: 'Four cells gone at once! Takeovers are the key to many hard puzzles.',
      },
    ],
  },
  {
    id: 'big-fence',
    title: 'Big takeover',
    summary: 'Three turfs can fill up three rows.',
    outro: 'In a puzzle, tap Hint when you’re stuck. The hint tells you when it’s time for a “Big takeover”.',
    steps: [
      {
        levelId: 'classic-6-hard-111',
        porcupines: [],
        focus: [pen(3), pen(4), pen(5)],
        showAnswer: true,
        action: 'cross',
        targets: [18, 19],
        prompt: 'A Takeover works with three turfs, too. These three lie completely in the bottom three rows and fill them. Cross out the outlined cells.',
        nudge: 'Look for the outlined cells.',
        done: 'Three turfs, three rows: nobody else fits.',
      },
      {
        levelId: 'classic-6-medium-14',
        porcupines: [],
        focus: [pen(0), pen(4), pen(5)],
        showAnswer: false,
        action: 'cross',
        targets: [7, 8, 14],
        prompt: 'Now with columns. The highlighted turfs fill the first three columns. Cross out the three other cells there.',
        nudge: 'Look in the first three columns, for cells outside the highlighted turfs.',
        done: 'Exactly! These are easy to miss, because three turfs cover a lot of the board.',
      },
      {
        levelId: 'classic-6-medium-34',
        porcupines: [],
        focus: [row(0), row(1), row(2)],
        showAnswer: false,
        action: 'cross',
        targets: [12, 15, 16, 17],
        prompt: 'Three turfs lie completely in the marked rows. Which ones? Cross out the cells there that belong to other turfs.',
        nudge: 'That turf fits completely in the marked rows. Look for turfs that also reach further down.',
        done: 'Great eye! Look for big takeovers when small ones run out.',
      },
    ],
  },
  {
    id: 'follow-through',
    title: 'Follow-through',
    summary: 'Try it in your head and see what goes wrong.',
    outro: 'In a puzzle, tap Hint when you’re stuck. The hint tells you when it’s time for “Follow-through”.',
    steps: [
      {
        levelId: 'classic-5-easy-247',
        porcupines: [],
        focus: [],
        showAnswer: true,
        action: 'place',
        targets: [15],
        whatIf: true,
        prompt: 'Sometimes you have to ask “what if?”. Let’s pretend there’s a loner on the outlined cell. Tap it.',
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
        prompt: 'If that were true, the highlighted turf would have only one spot left. Where?',
        nudge: 'Find the cell without a × in the highlighted turf.',
        doneFocus: [pen(1)],
        done: 'But now the highlighted turf has no room at all! So our first idea was wrong, and that cell must stay empty. That’s a Follow-through.',
      },
      {
        levelId: 'classic-5-medium-393',
        porcupines: [],
        focus: [],
        showAnswer: true,
        action: 'place',
        targets: [7],
        whatIf: true,
        prompt: 'Once more, with less help. What if there were a loner here?',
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
        prompt: 'The highlighted turf now has a single spot left. Place its loner.',
        nudge: 'Find the cell without a × in the highlighted turf.',
        doneFocus: [pen(2)],
        done: 'Again a turf without any room, so the first loner can’t be there. Now you know all the tricks the hints use!',
      },
    ],
  },
  {
    id: 'twins',
    title: 'Plus One',
    summary: 'The same tricks with two loners per turf.',
    outro: 'You’re ready for Plus One! Switch to it on the home screen, and start with an easy 9×9.',
    steps: [
      {
        levelId: 'twins-8-easy-14',
        porcupines: [44, 46],
        focus: [row(5)],
        showAnswer: true,
        hideMarks: true,
        action: 'cross',
        targets: [40, 41, 42, 43, 45, 47],
        prompt: 'In Plus One, every row, column and turf holds two loners. This row has both, so it’s full. Cross out the rest of it.',
        nudge: 'Cross out the outlined cells in the marked row.',
        done: 'With just one loner, the row would still have space. Always count to two!',
      },
      {
        levelId: 'twins-8-easy-14',
        porcupines: [44, 46],
        focus: [pen(5)],
        showAnswer: false,
        action: 'place',
        targets: [34, 50],
        prompt: 'The highlighted turf needs two loners, and it has exactly two open cells left. Fill both!',
        nudge: 'Find the two cells without a × in the highlighted turf.',
        done: 'Two at once! In Plus One, two open cells can be last spots.',
      },
      {
        levelId: 'twins-8-easy-34',
        porcupines: [],
        focus: [pen(5)],
        showAnswer: false,
        action: 'cross',
        targets: [25, 41],
        prompt: 'No room comes sooner, too: one free cell isn’t enough for two. Which two cells touch so much of this turf that only one cell would be left?',
        nudge: 'The turf would still have two free cells. Try right beside its middle.',
        done: 'Exactly. Two loners need more room, so you can rule out more.',
      },
    ],
  },
  {
    id: 'burrows',
    title: 'Underpass',
    summary: 'Two parts and an underpass are one turf.',
    outro: 'You’re ready for Underpass! Switch to it on the home screen, and start with an easy 6×6.',
    steps: [
      {
        levelId: 'burrows-6-easy-2',
        porcupines: [29],
        focus: [pen(3)],
        showAnswer: true,
        hideMarks: true,
        action: 'cross',
        targets: [18, 24, 25, 30, 31],
        prompt: 'This turf has two parts, joined by an underpass. They still share just one loner, and it is here. Cross out the whole other part.',
        nudge: 'Cross out the outlined cells at the other end of the underpass.',
        done: 'One loner fills both parts, however far apart they are.',
      },
      {
        levelId: 'burrows-6-easy-2',
        porcupines: [0, 19],
        focus: [pen(3)],
        showAnswer: false,
        action: 'place',
        targets: [29],
        prompt: 'No loner in the highlighted turf yet. One end of the underpass is all crossed out, so where does it live?',
        nudge: 'Look at the other end of the underpass. Which cell has no ×?',
        done: 'Always check both ends of an underpass before you decide.',
      },
      {
        levelId: 'burrows-6-easy-193',
        porcupines: [],
        focus: [pen(2)],
        showAnswer: false,
        action: 'cross',
        targets: [11],
        prompt: 'No room works here, too, but both parts have to be full. Which cell would leave no space at either end? Cross it out.',
        nudge: 'Its row covers one part, and its column covers the other.',
        done: 'A cell that blocks only one end is still possible. This one blocks both.',
      },
    ],
  },
];

/** The techniques hints explain. Each has a lesson and positions to practise on. */
export const TRICK_IDS = ['last-spot', 'no-room', 'fence', 'big-fence', 'follow-through'] as const satisfies readonly LessonId[];
export type TrickId = (typeof TRICK_IDS)[number];

/** The technique behind a hint, which is also its lesson. Null for hints that aren't a deduction. */
export function lessonForHint(explanation: Explanation): TrickId | null {
  switch (explanation.kind) {
    case 'forced':
      return 'last-spot';
    case 'wouldBlock':
      return 'no-room';
    case 'pigeonhole':
      return explanation.inner.length > 2 ? 'big-fence' : 'fence';
    case 'chain':
      return 'follow-through';
    default:
      return null;
  }
}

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
  if (isStepDone(step, state)) return step.doneFocus ?? [];
  if (step.searchFirst && state.misses === 0) return [];
  return step.focus;
}

/** What to do, in a few words. */
export function stepTask({ action, targets }: LessonStep): string {
  if (action === 'place') return targets.length === 1 ? 'Place a loner' : `Place ${targets.length} loners`;
  return targets.length === 1 ? 'Cross out 1 cell' : `Cross out ${targets.length} cells`;
}

/** The board to show: the step's position plus what the player found. */
export function stepBoard(puzzle: Puzzle, step: LessonStep, state: StepState): Board {
  const porcupines = new Set(step.porcupines);
  return Array.from({ length: puzzle.cellCount }, (_, cell) => {
    if (state.found.includes(cell)) {
      if (step.action === 'place') return 'porcupine';
      return 'marked';
    }
    if (step.marks?.includes(cell)) return 'marked';
    return porcupines.has(cell) ? 'porcupine' : 'empty';
  });
}

/** Cells to show with a soft ×, as Auto-X does. */
export function stepAutoMarks(puzzle: Puzzle, step: LessonStep, state: StepState): ReadonlySet<CellIndex> {
  return step.hideMarks ? new Set() : excludedCells(puzzle, stepBoard(puzzle, step, state));
}

/** Handles a drag: crosses out the answers it passes. Other cells don't count as mistakes. */
export function dragStep(step: LessonStep, state: StepState, cells: readonly CellIndex[]): StepState {
  if (step.action !== 'cross') return state;
  const hits = cells.filter((cell) => step.targets.includes(cell) && !state.found.includes(cell));
  return hits.length === 0 ? state : { ...state, found: [...state.found, ...hits], lastTap: 'right' };
}

/** Handles a tap. Taps on a finished step, or on a cell already found, change nothing. */
export function tapStep(puzzle: Puzzle, step: LessonStep, state: StepState, cell: CellIndex): StepState {
  if (isStepDone(step, state) || state.found.includes(cell)) return state;
  if (step.targets.includes(cell)) return { ...state, found: [...state.found, cell], lastTap: 'right' };
  const ruledOut = !!step.marks?.includes(cell) || stepAutoMarks(puzzle, step, state).has(cell);
  return { ...state, misses: state.misses + 1, lastTap: ruledOut ? 'ruledOut' : 'wrong' };
}
