import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { excludedCells } from '@/core/assist';
import { endlessKey, levelInfo } from '@/core/levelRegistry';
import type { CellIndex, LevelDefinition, Puzzle } from '@/core/types';
import { conflictCells, validate } from '@/core/validator';
import { haptics } from '@/services/haptics';
import type { Settings } from '@/services/storage';

import { gameReducer, initialGameState, puzzleFor, toSavedGame, type GameState } from './gameStore';
import { useProgress } from './ProgressContext';

const SAVE_DELAY_MS = 400;

export interface GameSession {
  readonly state: GameState;
  readonly puzzle: Puzzle;
  readonly conflicts: ReadonlySet<CellIndex>;
  /** Soft Auto-X marks (empty when the setting is off). */
  readonly autoMarks: ReadonlySet<CellIndex>;
  readonly porcupineCount: number;
  readonly settings: Settings;
  /** Best time for this level (or board size, in endless mode). */
  readonly bestMs: number | null;
  /** True right after the player solves the level, until dismissed. */
  readonly showWin: boolean;
  readonly actions: {
    tap(cell: CellIndex): void;
    dragMark(cells: CellIndex[], strokeId: number): void;
    undo(): void;
    redo(): void;
    reset(): void;
    hint(): void;
    dismissWin(): void;
    updateSettings(patch: Partial<Settings>): void;
  };
}

/**
 * State for one level on screen. Mount it with `key={level.id}` so a different
 * level always starts from fresh state.
 */
export function useGameSession(level: LevelDefinition): GameSession {
  const progressApi = useProgress();
  const { progress } = progressApi;
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    initialGameState(level, progress.games[level.id]),
  );
  const [dismissedWin, setDismissedWin] = useState<string | null>(null);
  const info = levelInfo(level.id);
  const isEndless = info?.kind === 'endless';

  const latest = useRef({ state, progressApi, isEndless });
  useEffect(() => {
    latest.current = { state, progressApi, isEndless };
  }, [state, progressApi, isEndless]);

  // --- Saving: debounced after moves, immediately on background and on leave. ---
  useEffect(() => {
    const save = () => {
      const { state: current, progressApi: api, isEndless: endless } = latest.current;
      // Finished endless boards are dropped (see recordWin), so don't write them back.
      if (endless && current.solved) return;
      api.saveGame(current.level.id, toSavedGame(current, Date.now()));
    };
    const timer = setTimeout(save, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state.board]);

  useEffect(() => {
    const persistNow = () => {
      const { state: current, progressApi: api, isEndless: endless } = latest.current;
      if (!(endless && current.solved)) api.saveGame(current.level.id, toSavedGame(current, Date.now()));
      api.flush();
    };
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') persistNow();
    });
    return () => {
      subscription.remove();
      // Leaving the screen: keep the board and the time spent.
      persistNow();
    };
  }, []);

  // --- Celebrate a solve once: record it and buzz. ---
  const winKey = state.solveCount > 0 ? `${state.level.id}:${state.solveCount}` : null;
  const handledWin = useRef<string | null>(null);
  useEffect(() => {
    if (!winKey || handledWin.current === winKey) return;
    handledWin.current = winKey;
    const { state: current, progressApi: api } = latest.current;
    haptics.success(api.progress.settings.haptics);
    api.recordWin(current.level, current.elapsedMs);
  }, [winKey]);

  // --- Derived view data. ---
  const settings = progress.settings;
  const puzzle = puzzleFor(state.level);
  const conflicts = useMemo(() => conflictCells(validate(puzzle, state.board)), [puzzle, state.board]);
  const autoMarks = useMemo(
    () => (settings.autoX ? excludedCells(puzzle, state.board) : new Set<CellIndex>()),
    [settings.autoX, puzzle, state.board],
  );
  const porcupineCount = state.board.filter((cell) => cell === 'porcupine').length;
  const bestMs =
    info?.kind === 'endless'
      ? (progress.endless[endlessKey(info.mode, info.size, info.endlessDifficulty ?? 'medium')]?.bestMs ?? null)
      : (progress.completed[level.id]?.bestMs ?? null);

  // --- Actions. Stable identities so memoized cells don't re-render needlessly. ---
  const actions = useMemo(
    () => ({
      tap: (cell: CellIndex) => {
        // Read the board from the ref so this callback never changes identity.
        const { state: current, progressApi: api } = latest.current;
        // Tapping a marked cell places a porcupine (empty → × → 🦔).
        if (!current.solved && current.board[cell] === 'marked') {
          haptics.place(api.progress.settings.haptics);
        }
        dispatch({ type: 'tap', cell, now: Date.now() });
      },
      dragMark: (cells: CellIndex[], strokeId: number) =>
        dispatch({ type: 'markCells', cells, strokeId, now: Date.now() }),
      undo: () => dispatch({ type: 'undo', now: Date.now() }),
      redo: () => dispatch({ type: 'redo', now: Date.now() }),
      reset: () => dispatch({ type: 'reset', now: Date.now() }),
      hint: () => {
        haptics.place(latest.current.progressApi.progress.settings.haptics);
        dispatch({ type: 'hint', now: Date.now() });
      },
      dismissWin: () => setDismissedWin(`${latest.current.state.level.id}:${latest.current.state.solveCount}`),
      updateSettings: (patch: Partial<Settings>) => latest.current.progressApi.updateSettings(patch),
    }),
    [],
  );

  return {
    state,
    puzzle,
    conflicts,
    autoMarks,
    porcupineCount,
    settings,
    bestMs,
    showWin: winKey !== null && dismissedWin !== winKey,
    actions,
  };
}
