import { applyExplanation, explainNextStep, focusGroups, targetCells, type Explanation, type GroupRef } from '@/core/explain';
import { createEmptyBoard, createPuzzle, hasMoves } from '@/core/puzzle';
import type { Board, CellIndex, CellState, LevelDefinition, Puzzle } from '@/core/types';
import { isSolved } from '@/core/validator';
import type { SavedGame } from '@/services/storage';

const HISTORY_LIMIT = 200;

/**
 * A hint currently shown to the player: the explained step, which cells to
 * highlight, and the board it was computed for. Tapping Hint again while the
 * board is unchanged applies the step.
 */
export interface ActiveHint {
  readonly explanation: Exclude<Explanation, { kind: 'none' }>;
  /** Where to look (highlighted). */
  readonly focus: readonly GroupRef[];
  /** What the conclusion is about (outlined). */
  readonly targets: readonly CellIndex[];
  readonly board: Board;
}

export interface GameState {
  readonly level: LevelDefinition;
  readonly board: Board;
  /** Previous boards, newest last. */
  readonly past: readonly Board[];
  /** Undone boards, newest last. */
  readonly future: readonly Board[];
  /** Gesture (drag or double tap) behind the newest history entry, so one gesture = one undo step. */
  readonly lastStrokeId: number | null;
  readonly solved: boolean;
  /**
   * This run was solved once, also if the player undid that since. It counts only
   * once; clearing the board starts a new run.
   */
  readonly won: boolean;
  /**
   * Increments each time a run is solved. The UI reacts to changes
   * (win modal, haptics, best time). Loading an already-solved save does not
   * bump it, so the celebration doesn't replay.
   */
  readonly solveCount: number;
  /** Time played so far, excluding the currently running stretch. */
  readonly elapsedMs: number;
  /** When the current stretch started, or null while paused or solved. */
  readonly resumedAt: number | null;
  readonly hint: ActiveHint | null;
  /** How many hints were explained, including before a reload. Undo doesn't take them back. */
  readonly hintsUsed: number;
}

/** Actions that touch the clock carry `now`, so the reducer stays pure. */
export type GameAction =
  | { type: 'tap'; cell: CellIndex; now: number }
  /** Double-tap mode, first tap: × on or off, or picks up a porcupine. */
  | { type: 'toggleMark'; cell: CellIndex; strokeId: number; now: number }
  /** Double-tap mode, second tap (same `strokeId`): places a porcupine, or clears one that was there. */
  | { type: 'doubleTap'; cell: CellIndex; strokeId: number; now: number }
  | { type: 'markCells'; cells: readonly CellIndex[]; strokeId: number; now: number }
  | { type: 'reset'; now: number }
  | { type: 'undo'; now: number }
  | { type: 'redo'; now: number }
  | { type: 'hint'; now: number }
  /** Stops the clock until the next move. */
  | { type: 'pause'; now: number }
  /** Restarts a paused clock without a move. */
  | { type: 'resume'; now: number };

/** Tap cycle: empty → marked → porcupine → empty. */
const NEXT_STATE: Record<CellState, CellState> = {
  empty: 'marked',
  marked: 'porcupine',
  porcupine: 'empty',
};

const puzzleCache = new WeakMap<LevelDefinition, Puzzle>();

/** Lookup tables for a level, built once per level object. */
export function puzzleFor(level: LevelDefinition): Puzzle {
  let puzzle = puzzleCache.get(level);
  if (!puzzle) {
    puzzle = createPuzzle(level);
    puzzleCache.set(level, puzzle);
  }
  return puzzle;
}

export function initialGameState(level: LevelDefinition, saved?: SavedGame): GameState {
  // A save from an older layout of this level is ignored rather than misapplied.
  const usable = saved && saved.board.length === level.size * level.size ? saved : undefined;
  const board = usable?.board ?? createEmptyBoard(level.size);
  const solved = isSolved(puzzleFor(level), board);
  return {
    level,
    board,
    past: [],
    future: [],
    lastStrokeId: null,
    solved,
    won: solved,
    solveCount: 0,
    elapsedMs: usable?.elapsedMs ?? 0,
    // The clock stays paused until the player's first move after loading.
    resumedAt: null,
    hint: null,
    hintsUsed: usable?.hintsUsed ?? 0,
  };
}

/** Elapsed time including the running stretch. */
export function elapsedAt(state: GameState, now: number): number {
  if (state.resumedAt === null) return state.elapsedMs;
  // The phone's clock can be set back.
  return state.elapsedMs + Math.max(0, now - state.resumedAt);
}

/** Snapshot for persistence. The running stretch is folded into `elapsedMs`. */
export function toSavedGame(state: GameState, now: number): SavedGame {
  return { board: state.board, elapsedMs: elapsedAt(state, now), hintsUsed: state.hintsUsed };
}

interface History {
  readonly past: readonly Board[];
  readonly future: readonly Board[];
  readonly lastStrokeId: number | null;
}

/**
 * Applies a new board: checks for a win, keeps the clock running unless solved,
 * and clears any shown hint (unless a new one is passed).
 */
function applyBoard(
  state: GameState,
  board: Board,
  history: History,
  now: number,
  hint: ActiveHint | null = null,
): GameState {
  const solved = isSolved(puzzleFor(state.level), board);
  const elapsedMs = elapsedAt(state, now);
  return {
    ...state,
    ...history,
    board,
    solved,
    won: state.won || solved,
    solveCount: solved && !state.won ? state.solveCount + 1 : state.solveCount,
    elapsedMs,
    resumedAt: solved ? null : now,
    // A hint that completes the puzzle has nothing left to point at.
    hint: solved ? null : hint,
  };
}

/** A regular move: pushes the old board onto history and clears redo. */
function commit(
  state: GameState,
  board: Board,
  now: number,
  strokeId: number | null = null,
  hint: ActiveHint | null = null,
): GameState {
  const continuesStroke = strokeId !== null && strokeId === state.lastStrokeId;
  const past = continuesStroke ? state.past : [...state.past, state.board].slice(-HISTORY_LIMIT);
  return applyBoard(state, board, { past, future: [], lastStrokeId: strokeId }, now, hint);
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'tap': {
      if (state.solved) return state;
      const board = [...state.board];
      board[action.cell] = NEXT_STATE[board[action.cell]];
      return commit(state, board, action.now);
    }
    case 'toggleMark': {
      if (state.solved) return state;
      const board = [...state.board];
      board[action.cell] = board[action.cell] === 'empty' ? 'marked' : 'empty';
      return commit(state, board, action.now, action.strokeId);
    }
    case 'doubleTap': {
      if (state.solved) return state;
      // Decide from the board before the first tap, which already changed this cell.
      const before = (action.strokeId === state.lastStrokeId && state.past.at(-1)) || state.board;
      const target: CellState = before[action.cell] === 'porcupine' ? 'empty' : 'porcupine';
      if (state.board[action.cell] === target) return state;
      const board = [...state.board];
      board[action.cell] = target;
      return commit(state, board, action.now, action.strokeId);
    }
    case 'markCells': {
      if (state.solved) return state;
      // Dragging only marks empty cells; it never overwrites porcupines or marks.
      const targets = action.cells.filter((cell) => state.board[cell] === 'empty');
      if (targets.length === 0) return state;
      const board = [...state.board];
      for (const cell of targets) board[cell] = 'marked';
      return commit(state, board, action.now, action.strokeId);
    }
    case 'reset': {
      if (!hasMoves(state.board)) return state;
      // After a win this is a new run, with its own time and hints.
      if (state.won) return { ...initialGameState(state.level), solveCount: state.solveCount };
      return commit(state, createEmptyBoard(state.level.size), action.now);
    }
    case 'undo': {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return applyBoard(
        state,
        previous,
        { past: state.past.slice(0, -1), future: [...state.future, state.board], lastStrokeId: null },
        action.now,
      );
    }
    case 'redo': {
      const next = state.future.at(-1);
      if (!next) return state;
      return applyBoard(
        state,
        next,
        { past: [...state.past, state.board], future: state.future.slice(0, -1), lastStrokeId: null },
        action.now,
      );
    }
    case 'hint': {
      if (state.solved) return state;
      // Second tap on an unchanged board: carry out the explained step.
      if (state.hint && state.hint.board === state.board) {
        return commit(state, applyExplanation(state.board, state.hint.explanation), action.now);
      }
      const puzzle = puzzleFor(state.level);
      const explanation = explainNextStep(puzzle, state.board);
      if (explanation.kind === 'none') return state;
      return {
        ...state,
        hintsUsed: state.hintsUsed + 1,
        hint: {
          explanation,
          focus: focusGroups(explanation),
          targets: targetCells(explanation),
          board: state.board,
        },
      };
    }
    case 'pause':
      return state.resumedAt === null ? state : { ...state, elapsedMs: elapsedAt(state, action.now), resumedAt: null };
    case 'resume':
      return state.solved || state.resumedAt !== null ? state : { ...state, resumedAt: action.now };
  }
}
