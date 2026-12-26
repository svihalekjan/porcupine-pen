// Saving progress and what a win changes. The bugs these tests describe cost players progress or times.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { afterWin } from '@/core/afterWin';
import { levelInfo, resolveLevel } from '@/core/levelRegistry';
import { createEmptyBoard, createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import type { Board } from '@/core/types';
import { solvedCount } from '@/core/unlock';
import { createProgressRepository, EMPTY_PROGRESS, type Progress } from '@/services/storage';
import { gameReducer, initialGameState, type GameState } from '@/store/gameStore';
import { withEndlessStarted, withGame, withLessonsRestarted, withWin } from '@/store/progressUpdates';

const level = resolveLevel('classic-5-easy-1')!;
const solution = solve(createPuzzle(level)).firstSolution!;
const NOON = new Date(2026, 11, 25, 12);

test('starting the lessons over keeps the Graduate achievement, also without the lessons added later', () => {
  const seven = ['basics', 'last-spot', 'no-room', 'fence', 'big-fence', 'follow-through', 'twins'];
  const restart = (lessonsDone: string[]) => withLessonsRestarted({ ...EMPTY_PROGRESS, lessonsDone });
  assert.equal(restart(seven).graduated, true);
  assert.deepEqual(restart(seven).lessonsDone, []);
  assert.equal(restart(seven.slice(1)).graduated, false);
});

/** Solves the board, one second per tap. */
function solveBoard(start: GameState, from: number): GameState {
  let state = start;
  let now = from;
  for (const cell of solution) {
    for (let tap = 0; tap < 2; tap++) state = gameReducer(state, { type: 'tap', cell, now: (now += 1000) });
  }
  return state;
}

describe('playing a solved puzzle again', () => {
  const won = solveBoard(initialGameState(level), 0);

  test('clearing the board starts with a new time, no hints and no way back to the solution', () => {
    const again = gameReducer({ ...won, hintsUsed: 2 }, { type: 'reset', now: 500_000 });
    assert.equal(again.elapsedMs, 0);
    assert.equal(again.resumedAt, null);
    assert.equal(again.hintsUsed, 0);
    assert.equal(again.past.length, 0);
    const second = solveBoard(again, 500_000);
    assert.equal(second.solved, true);
    assert.equal(second.elapsedMs, won.elapsedMs);
    assert.equal(second.solveCount, 2);
  });

  test('undoing and redoing the winning move is not another win', () => {
    let state = gameReducer(won, { type: 'undo', now: 20_000 });
    assert.equal(state.solved, false);
    state = gameReducer(state, { type: 'redo', now: 21_000 });
    assert.equal(state.solved, true);
    assert.equal(state.solveCount, 1);
  });

  test('clearing an unsolved board keeps the clock and can be undone', () => {
    const started = gameReducer(initialGameState(level), { type: 'tap', cell: 0, now: 1000 });
    const cleared = gameReducer(started, { type: 'reset', now: 5000 });
    assert.equal(cleared.elapsedMs, 4000);
    assert.equal(cleared.past.length, 2);
  });
});

describe('reading saved progress', () => {
  const progress: Progress = { ...EMPTY_PROGRESS, lessonsDone: ['basics'] };

  test('a failed read never leads to overwriting what is stored', async () => {
    const writes: string[] = [];
    const repo = createProgressRepository({
      getItem: async () => {
        throw new Error('disk busy');
      },
      setItem: async (key) => void writes.push(key),
    });
    assert.equal(await repo.load(), EMPTY_PROGRESS);
    await repo.save(EMPTY_PROGRESS);
    assert.deepEqual(writes, []);
  });

  test('a read that fails once is tried again', async () => {
    let reads = 0;
    const repo = createProgressRepository({
      getItem: async () => {
        if (++reads === 1) throw new Error('disk busy');
        return JSON.stringify(progress);
      },
      setItem: async () => {},
    });
    assert.deepEqual((await repo.load()).lessonsDone, ['basics']);
  });

  test('unreadable data is put aside before new progress is saved', async () => {
    const stored = new Map([['porcupine-pen/progress/v1', '{"games":']]);
    const repo = createProgressRepository({
      getItem: async (key) => stored.get(key) ?? null,
      setItem: async (key, value) => void stored.set(key, value),
    });
    await repo.save(await repo.load());
    assert.equal(stored.get('porcupine-pen/progress/v1/unreadable'), '{"games":');
    assert.deepEqual(JSON.parse(stored.get('porcupine-pen/progress/v1')!), EMPTY_PROGRESS);
  });
});

describe('stored boards', () => {
  const KEY = 'porcupine-pen/progress/v1';
  const board: Board = ['empty', 'marked', 'porcupine', 'empty'];
  const memory = (stored: Map<string, string>) =>
    createProgressRepository({
      getItem: async (key) => stored.get(key) ?? null,
      setItem: async (key, value) => void stored.set(key, value),
    });

  test('take one character per cell and come back unchanged', async () => {
    const stored = new Map<string, string>();
    const games = { [level.id]: { board, elapsedMs: 5, hintsUsed: 1 } };
    await memory(stored).save({ ...EMPTY_PROGRESS, games });
    assert.equal(JSON.parse(stored.get(KEY)!).games[level.id].board, '.xp.');
    assert.deepEqual((await memory(stored).load()).games, games);
  });

  test('from older versions still load', async () => {
    const old = JSON.stringify({ games: { [level.id]: { board, elapsedMs: 5 } } });
    assert.deepEqual((await memory(new Map([[KEY, old]])).load()).games[level.id].board, board);
  });

  test('with unknown cells are dropped', async () => {
    const games = { a: { board: '.x?', elapsedMs: 5 }, b: { board: ['empty', 'cactus'], elapsedMs: 5 }, c: { board: '', elapsedMs: 5 } };
    assert.deepEqual((await memory(new Map([[KEY, JSON.stringify({ games })]])).load()).games, {});
  });

  test('5000 solved 10×10 levels fit in what Android can read', async () => {
    const ids = Array.from({ length: 5000 }, (_, i) => `classic-10-medium-${i}`);
    const game = { board: Array.from({ length: 100 }, () => 'porcupine' as const), elapsedMs: 1234567, hintsUsed: 10 };
    const win = { bestMs: 1234567, completedAt: NOON.getTime(), hintsUsed: 10, noHints: true as const };
    const stored = new Map<string, string>();
    await memory(stored).save({
      ...EMPTY_PROGRESS,
      games: Object.fromEntries(ids.map((id) => [id, game])),
      completed: Object.fromEntries(ids.map((id) => [id, win])),
    });
    assert.ok(stored.get(KEY)!.length < 1_800_000, `${stored.get(KEY)!.length} characters`);
  });
});

describe('progress updates', () => {
  const endlessId = 'endless-classic-5-easy-7';
  const slot = 'classic-5-easy';
  const started: Board = createEmptyBoard(5).map((cell, i) => (i === 0 ? 'marked' : cell));
  const game = { board: started, elapsedMs: 1000, hintsUsed: 0 };

  test('an endless puzzle counts once, however often it is played', () => {
    let progress = withGame(withEndlessStarted(EMPTY_PROGRESS, slot, endlessId), endlessId, game);
    assert.ok(progress.games[endlessId]);
    progress = withWin(progress, { levelId: endlessId, timeMs: 9000, hintsUsed: 0, at: NOON });
    assert.deepEqual(progress.endless[slot], { currentId: null, solved: 1, bestMs: 9000 });
    assert.equal(progress.games[endlessId], undefined);
    // Its board isn't written back, so it can't pile up in the saved progress.
    assert.equal(withGame(progress, endlessId, game), progress);
    progress = withWin(progress, { levelId: endlessId, timeMs: 8000, hintsUsed: 0, at: NOON });
    assert.deepEqual(progress.endless[slot], { currentId: null, solved: 1, bestMs: 8000 });
  });

  test('only looking at a puzzle saves nothing', () => {
    const empty = { board: createEmptyBoard(5), elapsedMs: 0, hintsUsed: 0 };
    assert.equal(withGame(EMPTY_PROGRESS, level.id, empty), EMPTY_PROGRESS);
    // Clearing a board that was started does.
    const cleared = withGame(withGame(EMPTY_PROGRESS, level.id, game), level.id, empty);
    assert.equal(cleared.games[level.id], empty);
  });

  test('a slower win keeps the best time, and a solve without hints is remembered', () => {
    let progress = withWin(EMPTY_PROGRESS, { levelId: level.id, timeMs: 5000, hintsUsed: 1, at: NOON });
    assert.equal(progress.completed[level.id].noHints, undefined);
    progress = withWin(progress, { levelId: level.id, timeMs: 7000, hintsUsed: 0, at: NOON });
    assert.deepEqual(progress.completed[level.id], {
      bestMs: 5000,
      hintsUsed: 1,
      completedAt: NOON.getTime(),
      noHints: true,
    });
    assert.equal(solvedCount(progress.completed, 'classic', 5, 'easy'), 1);
  });

  test('a daily solved after its day is late, but stays on time when replayed', () => {
    const win = (id: string, before = EMPTY_PROGRESS) =>
      withWin(before, { levelId: id, timeMs: 5000, hintsUsed: 0, at: NOON });
    assert.equal(win('daily-2026-12-23').completed['daily-2026-12-23'].late, true);
    const onTime = { ...EMPTY_PROGRESS, completed: { 'daily-2026-12-23': { bestMs: 1, completedAt: 1 } } };
    assert.equal(win('daily-2026-12-23', onTime).completed['daily-2026-12-23'].late, undefined);
  });
});

describe('what the win card offers', () => {
  const after = (id: string, solved: string[], today = NOON) =>
    afterWin(id, levelInfo(id)!, { completed: Object.fromEntries(solved.map((s) => [s, {}])), endless: {} }, today);
  const list = (n: number) => Array.from({ length: n }, (_, i) => `classic-5-easy-${i + 1}`);

  test('levels: the next one, or the gap after replaying a later one', () => {
    assert.deepEqual(after('classic-5-easy-3', list(3)).next, {
      kind: 'level',
      label: 'Next: level 4',
      id: 'classic-5-easy-4',
    });
    assert.equal(after('classic-5-easy-9', [...list(3), 'classic-5-easy-9']).next?.label, 'Next: level 4');
    assert.match(after('classic-5-easy-100', list(100)).note!, /Endless Easy 5×5 is now open/);
    assert.equal(after('classic-5-easy-1000', list(1000)).next?.kind, 'back');
  });

  test('dailies: the other puzzle of that day, then nothing', () => {
    const both = ['daily-2026-12-25', 'daily-twins-2026-12-25'];
    assert.equal(after(both[0], [both[0]]).next?.label, 'Play Daily Plus One');
    assert.equal(after(both[1], [both[1]]).next?.label, 'Play Daily Classic');
    assert.match(after(both[0], both).note!, /Come back tomorrow/);
    assert.match(after(both[0], both, new Date(2026, 11, 26, 12)).note!, /Dec 25/);
  });

  test('endless and Underpass levels', () => {
    assert.deepEqual(after('endless-classic-5-easy-7', []).next, { kind: 'newEndless', label: 'New 5×5 puzzle' });
    assert.equal(after('burrows-6-easy-1', ['burrows-6-easy-1']).next?.label, 'Next: level 2');
    // Solved out of order in the trial: back to the gap.
    assert.equal(after('burrows-7-hard-2', ['burrows-7-hard-2']).next?.label, 'Next: level 1');
  });
});

test('settings and records from before Relaxed, the reminder and practice load with defaults; odd values are dropped', async () => {
  const load = (saved: unknown) =>
    createProgressRepository({ getItem: async () => JSON.stringify(saved), setItem: async () => {} }).load();
  const old = await load({ settings: { autoX: true } });
  assert.equal(old.settings.relaxed, false);
  assert.equal(old.settings.reminder, null);
  assert.equal(old.reminderOffered, false);
  assert.deepEqual(old.tricks, {});
  const odd = await load({ settings: { relaxed: 1, reminder: 5000 }, reminderOffered: true, tricks: { fence: { hints: 4 } } });
  assert.equal(odd.settings.relaxed, false);
  assert.equal(odd.settings.reminder, null);
  assert.equal(odd.reminderOffered, true);
  assert.deepEqual(odd.tricks, { fence: { hints: 4, rounds: 0, level: 0 } });
});
