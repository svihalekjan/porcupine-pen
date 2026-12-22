import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { excludedCells } from '@/core/assist';
import { LEVELS } from '@/core/levels';
import type { CellIndex, LevelDefinition, Puzzle } from '@/core/types';
import { conflictCells, validate } from '@/core/validator';
import { haptics } from '@/services/haptics';
import {
  DEFAULT_SETTINGS,
  progressRepository,
  type LevelRecord,
  type SavedGame,
  type Settings,
} from '@/services/storage';

import { gameReducer, initialGameState, puzzleFor, toSavedGame, type GameState } from './gameStore';

const SAVE_DELAY_MS = 400;

export interface GameSession {
  /** False until saved progress has been read. */
  readonly ready: boolean;
  readonly state: GameState;
  readonly puzzle: Puzzle;
  readonly conflicts: ReadonlySet<CellIndex>;
  /** Soft Auto-X marks (empty when the setting is off). */
  readonly autoMarks: ReadonlySet<CellIndex>;
  readonly porcupineCount: number;
  readonly settings: Settings;
  readonly completed: Readonly<Record<string, LevelRecord>>;
  /** True right after the player solves the level, until dismissed. */
  readonly showWin: boolean;
  readonly nextLevel: LevelDefinition | null;
  readonly actions: {
    tap(cell: CellIndex): void;
    dragMark(cells: CellIndex[], strokeId: number): void;
    undo(): void;
    redo(): void;
    reset(): void;
    hint(): void;
    selectLevel(level: LevelDefinition): void;
    dismissWin(): void;
    updateSettings(patch: Partial<Settings>): void;
  };
}

export function useGameSession(): GameSession {
  const [state, dispatch] = useReducer(gameReducer, LEVELS[0], (level) => initialGameState(level));
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [completed, setCompleted] = useState<Record<string, LevelRecord>>({});
  const [dismissedWin, setDismissedWin] = useState<string | null>(null);
  /** Saved boards for every level, so switching levels keeps progress. */
  const games = useRef<Record<string, SavedGame>>({});

  // --- Load saved progress once. ---
  useEffect(() => {
    let cancelled = false;
    progressRepository.load().then((progress) => {
      if (cancelled) return;
      games.current = { ...progress.games };
      setSettings(progress.settings);
      setCompleted(progress.completed);
      const level = LEVELS.find((l) => l.id === progress.currentLevelId) ?? LEVELS[0];
      dispatch({ type: 'loadLevel', level, saved: progress.games[level.id] });
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Save (debounced) whenever something worth keeping changes. ---
  const latest = useRef({ state, settings, completed });
  useEffect(() => {
    latest.current = { state, settings, completed };
  }, [state, settings, completed]);

  const persist = useCallback(() => {
    const current = latest.current;
    games.current[current.state.level.id] = toSavedGame(current.state, Date.now());
    void progressRepository.save({
      currentLevelId: current.state.level.id,
      games: games.current,
      completed: current.completed,
      settings: current.settings,
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(persist, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ready, persist, state.board, state.level, settings, completed]);

  // Flush when the app goes to the background, so the timer value is kept too.
  useEffect(() => {
    if (!ready) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') persist();
    });
    return () => subscription.remove();
  }, [ready, persist]);

  // --- Celebrate a solve: best time + haptic. Keyed so it runs once per solve. ---
  const winKey = state.solveCount > 0 ? `${state.level.id}:${state.solveCount}` : null;
  const handledWin = useRef<string | null>(null);
  useEffect(() => {
    if (!winKey || handledWin.current === winKey) return;
    handledWin.current = winKey;
    haptics.success(settings.haptics);
    const levelId = state.level.id;
    const timeMs = state.elapsedMs;
    setCompleted((prev) => {
      const best = prev[levelId]?.bestMs;
      return {
        ...prev,
        [levelId]: { bestMs: best === undefined ? timeMs : Math.min(best, timeMs), completedAt: Date.now() },
      };
    });
  }, [winKey, settings.haptics, state.level.id, state.elapsedMs]);

  // --- Derived view data. ---
  const puzzle = puzzleFor(state.level);
  const conflicts = useMemo(() => conflictCells(validate(puzzle, state.board)), [puzzle, state.board]);
  const autoMarks = useMemo(
    () => (settings.autoX ? excludedCells(puzzle, state.board) : new Set<CellIndex>()),
    [settings.autoX, puzzle, state.board],
  );
  const porcupineCount = state.board.filter((cell) => cell === 'porcupine').length;
  const levelIndex = LEVELS.findIndex((l) => l.id === state.level.id);
  const nextLevel = LEVELS[levelIndex + 1] ?? null;

  // --- Actions. Kept stable so memoized cells don't re-render needlessly. ---
  const hapticsOn = settings.haptics;
  const actions = useMemo(
    () => ({
      tap: (cell: CellIndex) => {
        // Read the board from the ref so this callback never changes identity.
        const { state: current, settings: currentSettings } = latest.current;
        // Tapping a marked cell places a porcupine (empty → × → 🦔).
        if (!current.solved && current.board[cell] === 'marked') {
          haptics.place(currentSettings.haptics);
        }
        dispatch({ type: 'tap', cell, now: Date.now() });
      },
      dragMark: (cells: CellIndex[], strokeId: number) =>
        dispatch({ type: 'markCells', cells, strokeId, now: Date.now() }),
      undo: () => dispatch({ type: 'undo', now: Date.now() }),
      redo: () => dispatch({ type: 'redo', now: Date.now() }),
      reset: () => dispatch({ type: 'reset', now: Date.now() }),
      hint: () => {
        haptics.place(hapticsOn);
        dispatch({ type: 'hint', now: Date.now() });
      },
      selectLevel: (level: LevelDefinition) => {
        // Keep the current board, then open the chosen level where it was left.
        games.current[latest.current.state.level.id] = toSavedGame(latest.current.state, Date.now());
        dispatch({ type: 'loadLevel', level, saved: games.current[level.id] });
      },
      dismissWin: () => setDismissedWin(winKey),
      updateSettings: (patch: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...patch })),
    }),
    [hapticsOn, winKey],
  );

  return {
    ready,
    state,
    puzzle,
    conflicts,
    autoMarks,
    porcupineCount,
    settings,
    completed,
    showWin: winKey !== null && dismissedWin !== winKey,
    nextLevel,
    actions,
  };
}
