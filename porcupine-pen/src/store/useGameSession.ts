import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { CELEBRATION_MS, winWaveMs } from '@/constants/winTiming';
import { excludedCells } from '@/core/assist';
import { endlessKey, levelInfo } from '@/core/levelRegistry';
import { lessonForHint } from '@/core/academy';
import { completePens } from '@/core/pens';
import type { Board, CellIndex, CellState, LevelDefinition, Puzzle } from '@/core/types';
import { conflictCells, validate } from '@/core/validator';
import { feedback } from '@/services/feedback';
import { haptics } from '@/services/haptics';
import { prepareSounds } from '@/services/sounds';
import type { Settings } from '@/services/storage';

import { gameReducer, initialGameState, puzzleFor, toSavedGame, type GameAction, type GameState } from './gameStore';
import { useProgress } from './ProgressContext';

const SAVE_DELAY_MS = 400;
/** Without a move for this long, the porcupines fall asleep. */
const DOZE_AFTER_MS = 20_000;
/** Two taps on one cell within this time count as a double tap. */
const DOUBLE_TAP_MS = 300;

function fullPens(puzzle: Puzzle, board: Board): Set<number> {
  return completePens(puzzle, board, conflictCells(validate(puzzle, board)));
}

/** Vibration and sound for a move: a tick for a new ×, more for a porcupine, and most if that fills a pen. */
function respondToMove(before: GameState, after: GameState, settings: Settings): void {
  // Solving has its own.
  if (after.solved) return;
  const added = (kind: CellState) => after.board.some((cell, i) => cell === kind && before.board[i] !== kind);
  if (!added('porcupine')) {
    if (added('marked')) feedback.mark(settings);
    return;
  }
  const puzzle = puzzleFor(after.level);
  const alreadyFull = fullPens(puzzle, before.board);
  const filled = [...fullPens(puzzle, after.board)].some((pen) => !alreadyFull.has(pen));
  if (!filled) feedback.place(settings);
  else if (puzzle.quota === 1) feedback.singlePenComplete(settings);
  else feedback.penComplete(settings);
}

export interface GameSession {
  readonly state: GameState;
  readonly puzzle: Puzzle;
  readonly conflicts: ReadonlySet<CellIndex>;
  /** Soft Auto-X marks (empty when the setting is off). */
  readonly autoMarks: ReadonlySet<CellIndex>;
  /** Pens that hold all their porcupines without a conflict. */
  readonly completePens: ReadonlySet<number>;
  readonly porcupineCount: number;
  /** The player hasn't made a move for a while. */
  readonly dozing: boolean;
  readonly settings: Settings;
  /** Best time for this level (or board size, in endless mode). */
  readonly bestMs: number | null;
  /** True once the level is solved in this session: the porcupines do their victory hop. */
  readonly celebrating: boolean;
  /** Solved, but the win card isn't open yet: the buttons are locked, so nothing gets in its way. */
  readonly finishing: boolean;
  /** The win card, once that animation has finished: open, or docked at the bottom to see the board. */
  readonly win: 'open' | 'docked' | null;
  readonly actions: {
    tap(cell: CellIndex): void;
    /** The tap cycle regardless of the double-tap setting (for screen readers). */
    cycle(cell: CellIndex): void;
    /** Places a loner, or turns × on or off, whatever the tap settings (for screen readers). */
    place(cell: CellIndex): void;
    toggleMark(cell: CellIndex): void;
    dragMark(cells: CellIndex[], strokeId: number): void;
    undo(): void;
    redo(): void;
    reset(): void;
    hint(): void;
    /** Stops the clock until the next move (e.g. while reading a lesson). */
    pause(): void;
    /** Moves the win card to the bottom. */
    dockWin(): void;
    openWin(): void;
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
  const [dockedWin, setDockedWin] = useState<string | null>(null);
  const info = levelInfo(level.id);

  const latest = useRef({ state, progressApi });
  useEffect(() => {
    latest.current = { state, progressApi };
  }, [state, progressApi]);

  // --- Saving: debounced after moves, immediately on background and on leave. ---
  useEffect(() => {
    const save = () => {
      const { state: current, progressApi: api } = latest.current;
      api.saveGame(current.level.id, toSavedGame(current, Date.now()));
    };
    const timer = setTimeout(save, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state.board, state.hintsUsed]);

  useEffect(() => {
    const persistNow = () => {
      const { state: current, progressApi: api } = latest.current;
      api.saveGame(current.level.id, toSavedGame(current, Date.now()));
      api.flush();
    };
    // Time spent outside the app doesn't count. A clock that wasn't running
    // (no move yet, or a lesson is open) stays stopped on return.
    let stoppedByLeaving = false;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        if (stoppedByLeaving) dispatch({ type: 'resume', now: Date.now() });
        stoppedByLeaving = false;
        return;
      }
      persistNow();
      if (latest.current.state.resumedAt !== null) stoppedByLeaving = true;
      dispatch({ type: 'pause', now: Date.now() });
    });
    return () => {
      subscription.remove();
      // Leaving the screen: keep the board and the time spent.
      persistNow();
    };
  }, []);

  const soundsOn = progress.settings.sounds;
  useEffect(() => {
    if (soundsOn) prepareSounds();
  }, [soundsOn]);

  // --- Celebrate a solve once: record it and buzz. ---
  const winKey = state.solveCount > 0 ? `${state.level.id}:${state.solveCount}` : null;
  const handledWin = useRef<string | null>(null);
  useEffect(() => {
    if (!winKey || handledWin.current === winKey) return;
    handledWin.current = winKey;
    const { state: current, progressApi: api } = latest.current;
    feedback.success(api.progress.settings);
    api.recordWin(current.level.id, current.elapsedMs, current.hintsUsed);
  }, [winKey]);

  // --- Remember which tricks need hints, to offer practice. ---
  const explained = state.hint?.explanation;
  useEffect(() => {
    const trick = explained && lessonForHint(explained);
    if (trick) latest.current.progressApi.countTrick(trick);
  }, [explained]);

  // --- Let the porcupines hop before the win card covers the board. ---
  const reduceMotion = useReducedMotion();
  const [revealedWin, setRevealedWin] = useState<string | null>(null);
  // Null again if the player undoes the winning move meanwhile.
  const activeWin = state.solved ? winKey : null;
  const partyMs = progress.settings.celebration === 'hop' ? 0 : CELEBRATION_MS;
  const waveMs = reduceMotion ? 0 : winWaveMs(level.size * (level.quota ?? 1)) + partyMs;
  useEffect(() => {
    if (!activeWin) return;
    const timer = setTimeout(() => setRevealedWin(activeWin), waveMs);
    return () => clearTimeout(timer);
  }, [activeWin, waveMs]);

  // --- Doze off when nothing happens; the next move or hint wakes everyone up. ---
  const [dozedAt, setDozedAt] = useState<{ board: Board; hint: GameState['hint'] } | null>(null);
  const { board, hint } = state;
  useEffect(() => {
    const timer = setTimeout(() => setDozedAt({ board, hint }), DOZE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [board, hint]);
  const dozing = !state.solved && dozedAt?.board === board && dozedAt.hint === hint;

  // --- Derived view data. ---
  const settings = progress.settings;
  const puzzle = puzzleFor(state.level);
  const conflicts = useMemo(() => conflictCells(validate(puzzle, state.board)), [puzzle, state.board]);
  const filledPens = useMemo(() => completePens(puzzle, state.board, conflicts), [puzzle, state.board, conflicts]);
  const autoMarks = useMemo(
    () => (settings.autoX ? excludedCells(puzzle, state.board) : new Set<CellIndex>()),
    [settings.autoX, puzzle, state.board],
  );
  const porcupineCount = state.board.filter((cell) => cell === 'porcupine').length;
  const bestMs =
    info?.kind === 'endless'
      ? (progress.endless[endlessKey(info.mode, info.size, info.difficulty)]?.bestMs ?? null)
      : (progress.completed[level.id]?.bestMs ?? null);

  // --- Actions. Stable identities so memoized cells don't re-render needlessly. ---
  const lastTap = useRef<{ cell: CellIndex; at: number; strokeId: number } | null>(null);
  const tapCounter = useRef(0);
  const actions = useMemo(() => {
    // Reads state from the ref so the callbacks never change identity.
    const play = (action: GameAction) => {
      const { state: current, progressApi: api } = latest.current;
      respondToMove(current, gameReducer(current, action), api.progress.settings);
      dispatch(action);
    };
    const cycle = (cell: CellIndex) => play({ type: 'tap', cell, now: Date.now() });
    // Its own stroke, so it never joins an earlier tap.
    const single = (type: 'doubleTap' | 'toggleMark', cell: CellIndex) =>
      play({ type, cell, strokeId: --tapCounter.current, now: Date.now() });
    return {
      cycle,
      place: (cell: CellIndex) => single('doubleTap', cell),
      toggleMark: (cell: CellIndex) => single('toggleMark', cell),
      tap: (cell: CellIndex) => {
        if (!latest.current.progressApi.progress.settings.doubleTap) {
          cycle(cell);
          return;
        }
        // The first tap acts at once (no waiting to see if a second one follows);
        // a quick second tap then turns the result into a porcupine.
        const now = Date.now();
        const previous = lastTap.current;
        if (previous && previous.cell === cell && now - previous.at <= DOUBLE_TAP_MS) {
          lastTap.current = null;
          play({ type: 'doubleTap', cell, strokeId: previous.strokeId, now });
          return;
        }
        // Negative, so tap ids never match the drag ids counted by the grid.
        const strokeId = --tapCounter.current;
        lastTap.current = { cell, at: now, strokeId };
        play({ type: 'toggleMark', cell, strokeId, now });
      },
      dragMark: (cells: CellIndex[], strokeId: number) => {
        lastTap.current = null;
        play({ type: 'markCells', cells, strokeId, now: Date.now() });
      },
      undo: () => dispatch({ type: 'undo', now: Date.now() }),
      redo: () => dispatch({ type: 'redo', now: Date.now() }),
      reset: () => dispatch({ type: 'reset', now: Date.now() }),
      hint: () => {
        const { state: current, progressApi: api } = latest.current;
        // The second tap makes the move it explained, so that feels like any other move.
        if (current.hint?.board === current.board) {
          play({ type: 'hint', now: Date.now() });
          return;
        }
        haptics.place(api.progress.settings.haptics);
        dispatch({ type: 'hint', now: Date.now() });
      },
      pause: () => dispatch({ type: 'pause', now: Date.now() }),
      dockWin: () => setDockedWin(`${latest.current.state.level.id}:${latest.current.state.solveCount}`),
      openWin: () => setDockedWin(null),
      updateSettings: (patch: Partial<Settings>) => latest.current.progressApi.updateSettings(patch),
    };
  }, []);

  return {
    state,
    puzzle,
    conflicts,
    autoMarks,
    completePens: filledPens,
    porcupineCount,
    dozing,
    settings,
    bestMs,
    celebrating: activeWin !== null && !reduceMotion,
    finishing: activeWin !== null && revealedWin !== activeWin,
    win: activeWin === null || revealedWin !== activeWin ? null : dockedWin === activeWin ? 'docked' : 'open',
    actions,
  };
}
