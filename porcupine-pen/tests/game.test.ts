/**
 * Game state (reducer), saved progress and the daily streak.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { resolveLevel } from '@/core/levelRegistry';
import { LEVELS } from '@/core/levels';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { computeStreak } from '@/core/streak';
import { createProgressRepository } from '@/services/storage';
import { elapsedAt, gameReducer, initialGameState, toSavedGame, type GameState } from '@/store/gameStore';

const level = LEVELS[1]; // 6×6
const solution = solve(createPuzzle(level), 1).firstSolution!;
const place = (s: GameState, cell: number, now = 0) =>
  gameReducer(gameReducer(s, { type: 'tap', cell, now }), { type: 'tap', cell, now });

describe('reducer', () => {
  test('tap cycles empty → × → porcupine → empty', () => {
    let s = initialGameState(level);
    s = gameReducer(s, { type: 'tap', cell: 0, now: 0 });
    assert.equal(s.board[0], 'marked');
    s = gameReducer(s, { type: 'tap', cell: 0, now: 0 });
    assert.equal(s.board[0], 'porcupine');
    s = gameReducer(s, { type: 'tap', cell: 0, now: 0 });
    assert.equal(s.board[0], 'empty');
  });

  test('a drag marks only empty cells and undoes as one step', () => {
    let s = place(initialGameState(level), 0);
    s = gameReducer(s, { type: 'markCells', cells: [0, 1, 2], strokeId: 1, now: 0 });
    s = gameReducer(s, { type: 'markCells', cells: [3], strokeId: 1, now: 0 });
    assert.equal(s.board[0], 'porcupine');
    assert.equal(s.board[3], 'marked');
    s = gameReducer(s, { type: 'undo', now: 0 });
    assert.equal(s.board[1], 'empty');
    assert.equal(s.board[3], 'empty');
    s = gameReducer(s, { type: 'redo', now: 0 });
    assert.equal(s.board[3], 'marked');
  });

  test('timer starts on the first move and survives save/load paused', () => {
    let s = initialGameState(level);
    assert.equal(s.resumedAt, null);
    s = gameReducer(s, { type: 'tap', cell: 0, now: 1000 });
    s = gameReducer(s, { type: 'tap', cell: 1, now: 4000 });
    assert.equal(elapsedAt(s, 6000), 5000);
    const loaded = initialGameState(level, toSavedGame(s, 6000));
    assert.equal(loaded.elapsedMs, 5000);
    assert.equal(loaded.resumedAt, null);
    assert.equal(loaded.board[0], 'marked');
  });

  test('a save with the wrong size is ignored', () => {
    assert.equal(initialGameState(level, { board: ['empty'], elapsedMs: 9 }).board.length, 36);
  });

  test('hint: first tap explains without changing the board, second tap applies', () => {
    const start = initialGameState(level);
    const explained = gameReducer(start, { type: 'hint', now: 0 });
    assert.ok(explained.hint);
    assert.equal(explained.board, start.board);
    const applied = gameReducer(explained, { type: 'hint', now: 1 });
    assert.notEqual(applied.board, start.board);
    assert.equal(applied.hint, null);
    assert.equal(applied.past.length, 1, 'applying a hint can be undone');
  });

  test('a board change after a hint makes the next tap explain again', () => {
    const explained = gameReducer(initialGameState(level), { type: 'hint', now: 0 });
    const moved = gameReducer(explained, { type: 'tap', cell: 0, now: 1 });
    assert.equal(moved.hint, null);
    const again = gameReducer(moved, { type: 'hint', now: 2 });
    assert.ok(again.hint);
    assert.equal(again.board, moved.board);
  });

  test('hints solve the level once; solved boards are locked; undo unsolves', () => {
    let s = initialGameState(level);
    for (let i = 0; i < 200 && !s.solved; i++) s = gameReducer(s, { type: 'hint', now: i });
    assert.equal(s.solved, true);
    assert.equal(s.solveCount, 1);
    assert.equal(s.hint, null);
    assert.equal(s.resumedAt, null);
    assert.equal(gameReducer(s, { type: 'tap', cell: 0, now: 99 }), s);
    const undone = gameReducer(s, { type: 'undo', now: 100 });
    assert.equal(undone.solved, false);
    assert.equal(undone.resumedAt, 100);
  });

  test('loading an already-solved save does not celebrate again', () => {
    const solved = solution.reduce((s, cell) => place(s, cell), initialGameState(level));
    assert.equal(solved.solved, true);
    assert.equal(initialGameState(level, toSavedGame(solved, 0)).solveCount, 0);
  });

  test('works for Twins boards too', () => {
    const twins = resolveLevel('twins-8-easy-1')!;
    const twinsSolution = solve(createPuzzle(twins), 1).firstSolution!;
    const solved = twinsSolution.reduce((s, cell) => place(s, cell), initialGameState(twins));
    assert.equal(solved.solved, true);
  });
});

describe('saved progress', () => {
  const memoryRepo = () => {
    const mem = new Map<string, string>();
    const repo = createProgressRepository({
      getItem: async (k) => mem.get(k) ?? null,
      setItem: async (k, v) => {
        mem.set(k, v);
      },
    });
    return { mem, repo };
  };

  test('round trip', async () => {
    const { repo } = memoryRepo();
    await repo.save({
      games: { 'classic-6-easy-3': { board: Array(36).fill('empty'), elapsedMs: 5000 } },
      completed: { 'classic-5-easy-1': { bestMs: 1234, completedAt: 1 } },
      endless: { 'twins-8-hard': { currentId: 'endless-twins-8-hard-1', solved: 3, bestMs: 900 } },
      settings: { autoX: true, haptics: false, theme: 'night' },
    });
    const back = await repo.load();
    assert.equal(back.games['classic-6-easy-3'].elapsedMs, 5000);
    assert.equal(back.completed['classic-5-easy-1'].bestMs, 1234);
    assert.equal(back.endless['twins-8-hard'].solved, 3);
    assert.deepEqual(back.settings, { autoX: true, haptics: false, theme: 'night' });
  });

  test('old starter ids are migrated; missing theme defaults', async () => {
    const { mem, repo } = memoryRepo();
    mem.set(
      'porcupine-pen/progress/v1',
      JSON.stringify({
        currentLevelId: 'starter-6',
        games: { 'starter-6': { board: Array(36).fill('empty'), elapsedMs: 5 } },
        completed: { 'starter-5': { bestMs: 1234, completedAt: 1 } },
        settings: { autoX: true, haptics: true },
      }),
    );
    const p = await repo.load();
    assert.equal(p.completed['classic-5-easy-1']?.bestMs, 1234);
    assert.ok(p.games['classic-6-easy-1']);
    assert.equal(p.settings.theme, 'meadow');
  });

  test('corrupt or invalid data never crashes', async () => {
    const { mem, repo } = memoryRepo();
    mem.set('porcupine-pen/progress/v1', '{not json');
    assert.deepEqual((await repo.load()).games, {});
    mem.set(
      'porcupine-pen/progress/v1',
      JSON.stringify({ games: { x: { board: ['lava'], elapsedMs: 1 } }, settings: { autoX: 'yes', theme: 'neon' } }),
    );
    const p = await repo.load();
    assert.equal(p.games.x, undefined);
    assert.equal(p.settings.autoX, false);
    assert.equal(p.settings.theme, 'meadow');
  });
});

describe('daily streak', () => {
  const ids = (...days: string[]) => days.map((d) => `daily-${d}`);
  const today = new Date(2026, 11, 22);

  test('still alive from yesterday before playing today', () => {
    const s = computeStreak(ids('2026-12-20', '2026-12-21'), today);
    assert.equal(s.current, 2);
    assert.equal(s.solvedToday, false);
  });

  test('either daily counts, both on one day count once', () => {
    assert.equal(computeStreak([...ids('2026-12-21'), 'daily-twins-2026-12-22'], today).current, 2);
    assert.equal(computeStreak([...ids('2026-12-22'), 'daily-twins-2026-12-22'], today).current, 1);
  });

  test('a missed day resets the current streak but keeps the best', () => {
    const s = computeStreak(ids('2026-12-19', '2026-12-20'), today);
    assert.equal(s.current, 0);
    assert.equal(s.best, 2);
  });

  test('month and year boundaries; non-daily ids ignored', () => {
    assert.equal(computeStreak([...ids('2026-11-30', '2026-12-01', '2026-12-02'), 'classic-5-easy-1'], today).best, 3);
    assert.equal(computeStreak(ids('2026-12-31', '2027-01-01'), new Date(2027, 0, 1)).current, 2);
  });
});
