import { useMemo, useReducer } from 'react';

import { createEmptyBoard, createPuzzle } from '@/core/puzzle';
import type { Board, CellIndex, CellState, LevelDefinition, Puzzle } from '@/core/types';
import { conflictCells, isSolved, validate } from '@/core/validator';

const HISTORY_LIMIT = 200;

export interface GameState {
  readonly level: LevelDefinition;
  readonly board: Board;
  /** Previous boards, newest last. */
  readonly past: readonly Board[];
  /** Undone boards, newest last. */
  readonly future: readonly Board[];
  /** Drag gesture that produced the newest history entry, so one drag = one undo step. */
  readonly lastStrokeId: number | null;
}

export type GameAction =
  | { type: 'tap'; cell: CellIndex }
  | { type: 'markCells'; cells: readonly CellIndex[]; strokeId: number }
  | { type: 'reset' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'loadLevel'; level: LevelDefinition };

/** Tap cycle: empty → marked → porcupine → empty. */
const NEXT_STATE: Record<CellState, CellState> = {
  empty: 'marked',
  marked: 'porcupine',
  porcupine: 'empty',
};

export function initialGameState(level: LevelDefinition): GameState {
  return { level, board: createEmptyBoard(level.size), past: [], future: [], lastStrokeId: null };
}

/** Records `board` as the new current board, pushing the old one onto history. */
function commit(state: GameState, board: Board, strokeId: number | null = null): GameState {
  if (board === state.board) return state;
  const continuesStroke = strokeId !== null && strokeId === state.lastStrokeId;
  return {
    ...state,
    board,
    past: continuesStroke ? state.past : [...state.past, state.board].slice(-HISTORY_LIMIT),
    future: [],
    lastStrokeId: strokeId,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'tap': {
      const board = [...state.board];
      board[action.cell] = NEXT_STATE[board[action.cell]];
      return commit(state, board);
    }
    case 'markCells': {
      // Dragging only marks empty cells; it never overwrites porcupines or marks.
      const targets = action.cells.filter((cell) => state.board[cell] === 'empty');
      if (targets.length === 0) return state;
      const board = [...state.board];
      for (const cell of targets) board[cell] = 'marked';
      return commit(state, board, action.strokeId);
    }
    case 'reset': {
      if (state.board.every((cell) => cell === 'empty')) return state;
      return commit(state, createEmptyBoard(state.level.size));
    }
    case 'undo': {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        ...state,
        board: previous,
        past: state.past.slice(0, -1),
        future: [...state.future, state.board],
        lastStrokeId: null,
      };
    }
    case 'redo': {
      const next = state.future.at(-1);
      if (!next) return state;
      return {
        ...state,
        board: next,
        past: [...state.past, state.board],
        future: state.future.slice(0, -1),
        lastStrokeId: null,
      };
    }
    case 'loadLevel':
      return initialGameState(action.level);
  }
}

export interface GameView {
  readonly state: GameState;
  readonly puzzle: Puzzle;
  readonly conflicts: ReadonlySet<CellIndex>;
  readonly solved: boolean;
  readonly porcupineCount: number;
  readonly dispatch: (action: GameAction) => void;
}

/** Game state plus derived values (conflicts, win state) for the UI. */
export function useGame(initialLevel: LevelDefinition): GameView {
  const [state, dispatch] = useReducer(gameReducer, initialLevel, initialGameState);
  const puzzle = useMemo(() => createPuzzle(state.level), [state.level]);
  const conflicts = useMemo(
    () => conflictCells(validate(puzzle, state.board)),
    [puzzle, state.board],
  );
  const solved = useMemo(() => isSolved(puzzle, state.board), [puzzle, state.board]);
  const porcupineCount = state.board.filter((cell) => cell === 'porcupine').length;
  return { state, puzzle, conflicts, solved, porcupineCount, dispatch };
}
