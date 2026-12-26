/**
 * Game state (reducer), saved progress and the daily streak.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { dailyLevelId, levelInfo, resolveLevel } from '@/core/levelRegistry';
import { LEVELS } from './starterLevels';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';
import { completePens } from '@/core/pens';
import { firstUnsolvedLevelId, nextChallenge } from '@/core/challenge';
import { closestEndless, endlessUnlock, isLevelUnlocked, LEVELS_TO_UNLOCK_ENDLESS } from '@/core/unlock';
import { addMonths, monthOf, monthTitle, monthWeeks } from '@/core/calendar';
import { LESSONS } from '@/core/academy';
import { CHARACTER_IDS, characterFor, CYBER_CREW, squadOf, STARTER, toggleBench } from '@/core/characters';
import { CELEBRATION_IDS, earnedRewards, newRewards, REWARD_THEME_IDS, REWARDS, unlockedCharacters, type RewardInput } from '@/core/rewards';
import { addRecent, findResume, type ResumeInput } from '@/core/resume';
import { dailyShareText } from '@/core/share';
import { computeStats } from '@/core/stats';
import { computeStreak, isLateDaily, onTimeIds, recentDays } from '@/core/streak';
import { conflictCells, validate } from '@/core/validator';
import { techniqueName } from '@/components/Game/hintText';
import { hopDelay, winWaveMs } from '@/constants/winTiming';
import { celebrationPose, MOVE_ROOM } from '@/components/UI/moves';
import { boardPattern, PATTERN_COUNT } from '@/components/Board/penPatterns';
import { createProgressRepository } from '@/services/storage';
import { elapsedAt, gameReducer, initialGameState, toSavedGame, type GameState } from '@/store/gameStore';

import { boardWith } from './helpers';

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

  test('deductions have a technique name, fixing a mistake does not', () => {
    const names = new Set<string>();
    for (const id of ['classic-6-easy-1', 'classic-8-hard-1', 'classic-9-hard-1', 'twins-8-hard-1']) {
      let s = initialGameState(resolveLevel(id)!);
      for (let i = 0; i < 400 && !s.solved; i++) {
        s = gameReducer(s, { type: 'hint', now: i });
        const name = s.hint && techniqueName(s.hint.explanation);
        if (name) names.add(name.replace('spots', 'spot'));
      }
    }
    assert.deepEqual([...names].sort(), ['Big takeover', 'Follow-through', 'Last spot', 'No room', 'Takeover']);

    const wrong = [...Array(36).keys()].find((cell) => !solution.includes(cell))!;
    const mistake = gameReducer(place(initialGameState(level), wrong), { type: 'hint', now: 0 });
    assert.equal(techniqueName(mistake.hint!.explanation), null);
  });

  test('hints are counted once each, survive undo and save/load', () => {
    let s = gameReducer(initialGameState(level), { type: 'hint', now: 0 });
    s = gameReducer(s, { type: 'hint', now: 1 }); // applies the same hint
    assert.equal(s.hintsUsed, 1);
    s = gameReducer(s, { type: 'undo', now: 2 });
    s = gameReducer(s, { type: 'hint', now: 3 });
    assert.equal(s.hintsUsed, 2);
    assert.equal(initialGameState(level, toSavedGame(s, 4)).hintsUsed, 2);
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

  test('works for Plus One boards too', () => {
    const twins = resolveLevel('twins-8-easy-1')!;
    const twinsSolution = solve(createPuzzle(twins), 1).firstSolution!;
    const solved = twinsSolution.reduce((s, cell) => place(s, cell), initialGameState(twins));
    assert.equal(solved.solved, true);
  });
});

describe('pausing', () => {
  test('the clock stops until the next move, and the hint stays', () => {
    const moved = gameReducer(initialGameState(level), { type: 'tap', cell: 0, now: 1000 });
    const hinted = gameReducer(moved, { type: 'hint', now: 3000 });
    const paused = gameReducer(hinted, { type: 'pause', now: 5000 });
    assert.equal(elapsedAt(paused, 90_000), 4000);
    assert.equal(paused.hint, hinted.hint);
    assert.equal(gameReducer(paused, { type: 'pause', now: 95_000 }), paused);
    const back = gameReducer(paused, { type: 'tap', cell: 0, now: 100_000 });
    assert.equal(elapsedAt(back, 101_000), 5000);
  });

  test('coming back to the app restarts the clock, but not on a solved board', () => {
    const moved = gameReducer(initialGameState(level), { type: 'tap', cell: 0, now: 1000 });
    const away = gameReducer(moved, { type: 'pause', now: 4000 });
    const back = gameReducer(away, { type: 'resume', now: 60_000 });
    assert.equal(elapsedAt(back, 62_000), 5000);
    assert.equal(gameReducer(back, { type: 'resume', now: 70_000 }), back, 'already running');
    const solved = { ...away, solved: true };
    assert.equal(gameReducer(solved, { type: 'resume', now: 60_000 }), solved);
  });
});

describe('double-tap mode', () => {
  const tapOnce = (s: GameState, cell: number, strokeId: number) =>
    gameReducer(s, { type: 'toggleMark', cell, strokeId, now: 0 });
  const tapTwice = (s: GameState, cell: number, strokeId: number) =>
    gameReducer(tapOnce(s, cell, strokeId), { type: 'doubleTap', cell, strokeId, now: 0 });

  test('single taps switch × on and off', () => {
    const marked = tapOnce(initialGameState(level), 0, -1);
    assert.equal(marked.board[0], 'marked');
    assert.equal(tapOnce(marked, 0, -2).board[0], 'empty');
  });

  test('a double tap places a porcupine on an empty or marked cell, as one undo step', () => {
    const start = initialGameState(level);
    const placed = tapTwice(start, 0, -1);
    assert.equal(placed.board[0], 'porcupine');
    assert.equal(gameReducer(placed, { type: 'undo', now: 0 }).board, start.board);

    const marked = tapOnce(start, 0, -1);
    const onMark = tapTwice(marked, 0, -2);
    assert.equal(onMark.board[0], 'porcupine');
    assert.equal(gameReducer(onMark, { type: 'undo', now: 0 }).board, marked.board);
  });

  test('a single or double tap on a porcupine picks it up', () => {
    const placed = tapTwice(initialGameState(level), 0, -1);
    assert.equal(tapOnce(placed, 0, -2).board[0], 'empty');
    assert.equal(tapTwice(placed, 0, -2).board[0], 'empty');
  });

  test('solves a level', () => {
    const s = solution.reduce((state, cell, i) => tapTwice(state, cell, -1 - i), initialGameState(level));
    assert.equal(s.solved, true);
    assert.equal(s.solveCount, 1);
  });
});

describe('full pens', () => {
  const fullPens = (def: typeof level, cells: readonly number[]) => {
    const puzzle = createPuzzle(def);
    const board = boardWith(puzzle.cellCount, cells);
    return completePens(puzzle, board, conflictCells(validate(puzzle, board)));
  };

  test('Classic: one porcupine fills a pen; the solution fills all', () => {
    assert.equal(fullPens(level, []).size, 0);
    assert.deepEqual([...fullPens(level, [solution[0]])], [level.regions[solution[0]]]);
    assert.equal(fullPens(level, solution).size, level.size);
  });

  test('a conflicting porcupine does not fill its pen', () => {
    assert.equal(fullPens(level, [0, 1]).size, 0);
  });

  test('Plus One: a pen needs both', () => {
    const twins = resolveLevel('twins-8-easy-1')!;
    const cells = solve(createPuzzle(twins), 1).firstSolution!;
    const pen = twins.regions[cells[0]];
    const pair = cells.filter((cell) => twins.regions[cell] === pen);
    assert.equal(fullPens(twins, pair.slice(0, 1)).size, 0);
    assert.deepEqual([...fullPens(twins, pair)], [pen]);
  });
});

describe('board drawing', () => {
  test('win animation: hops in order and stays short on the biggest board', () => {
    assert.equal(hopDelay(0, 5), 0);
    assert.ok(hopDelay(2, 5) > hopDelay(1, 5));
    assert.ok(winWaveMs(20) < 2000);
  });

  test('every character has its own celebration move, which ends as it began and stays in its room', () => {
    const still = { x: 0, y: 0, turn: 0, scaleX: 1, scaleY: 1, opacity: 1 };
    const moves = CHARACTER_IDS.map((id) => {
      assert.deepEqual(celebrationPose(id, 0), still);
      assert.deepEqual(celebrationPose(id, 1), still);
      const poses = Array.from({ length: 101 }, (_, i) => celebrationPose(id, i / 100));
      for (const { x, y, turn, scaleX, scaleY, opacity } of poses) {
        const values = [x, y, turn, scaleX, scaleY, opacity];
        assert.ok(values.every(Number.isFinite), id);
        // How far the top of its box rises, turned as it is.
        const angle = (turn * Math.PI) / 180;
        const top = (Math.abs(Math.cos(angle)) * scaleY + Math.abs(Math.sin(angle)) * scaleX) / 2 - y - 0.5;
        assert.ok(top <= MOVE_ROOM, `${id} rises ${top}`);
      }
      return JSON.stringify(poses);
    });
    assert.equal(new Set(moves).size, CHARACTER_IDS.length);
  });

  test('each of the 12 possible pens has its own pattern', () => {
    const drawn = Array.from({ length: 12 }, (_, pen) => boardPattern([pen], 1, 36));
    assert.equal(PATTERN_COUNT, 12);
    // theme.ts can't be imported here (React Native), so count the colours in its source.
    const palettes = [...readFileSync(join(__dirname, '../src/constants/theme.ts'), 'utf8').matchAll(/regions: \[([^\]]*)\]/g)];
    assert.equal(palettes.length, 11);
    for (const [, colors] of palettes) assert.equal(new Set(colors.match(/#[0-9A-F]{6}/g)).size, 12, 'and its own colour');
    assert.equal(new Set(drawn.map((p) => `${p.stroke}|${p.fill}`)).size, 12);
    for (const p of drawn) assert.doesNotMatch(p.stroke + p.fill, /NaN|undefined/);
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
      games: { 'classic-6-easy-3': { board: Array(36).fill('empty'), elapsedMs: 5000, hintsUsed: 3 } },
      completed: {
        'classic-5-easy-1': { bestMs: 1234, completedAt: 1, hintsUsed: 0 },
        'daily-2026-12-22': { bestMs: 1, completedAt: 1, late: true, noHints: true },
      },
      endless: { 'twins-8-hard': { currentId: 'endless-twins-8-hard-1', solved: 3, bestMs: 900 } },
      recent: ['classic-6-easy-3'],
      lessonsDone: ['fence'],
      graduated: true,
      reminderOffered: true,
      tricks: { fence: { hints: 2, rounds: 1, level: 1 } },
      settings: { autoX: true, haptics: false, sounds: false, theme: 'contrast', doubleTap: true, penPatterns: true, boldLines: true, relaxed: true, reminder: 1140, benched: ['riot'], celebration: 'confetti' },
    });
    const back = await repo.load();
    assert.equal(back.games['classic-6-easy-3'].elapsedMs, 5000);
    assert.equal(back.games['classic-6-easy-3'].hintsUsed, 3);
    assert.equal(back.completed['classic-5-easy-1'].hintsUsed, 0);
    assert.equal(back.completed['classic-5-easy-1'].late, undefined);
    assert.equal(back.completed['daily-2026-12-22'].late, true);
    assert.equal(back.completed['daily-2026-12-22'].noHints, true);
    assert.equal(back.completed['classic-5-easy-1'].bestMs, 1234);
    assert.equal(back.endless['twins-8-hard'].solved, 3);
    assert.deepEqual(back.recent, ['classic-6-easy-3']);
    assert.deepEqual(back.lessonsDone, ['fence']);
    assert.equal(back.graduated, true);
    assert.equal(back.reminderOffered, true);
    assert.deepEqual(back.tricks, { fence: { hints: 2, rounds: 1, level: 1 } });
    assert.deepEqual(back.settings, {
      autoX: true,
      haptics: false,
      sounds: false,
      theme: 'contrast',
      doubleTap: true,
      penPatterns: true,
      boldLines: true,
      relaxed: true,
      reminder: 1140,
      benched: ['riot'],
      celebration: 'confetti',
    });
  });

  test('progress of the Underpass trial moves to the new lists', async () => {
    const { mem, repo } = memoryRepo();
    mem.set(
      'porcupine-pen/progress/v1',
      JSON.stringify({
        games: { 'burrows-3': { board: 'p'.padEnd(36, '.'), elapsedMs: 5 } },
        completed: { 'burrows-1': { bestMs: 1234, completedAt: 1, hintsUsed: 0 } },
        recent: ['burrows-3'],
      }),
    );
    const p = await repo.load();
    assert.equal(p.completed['burrows-6-easy-1']?.bestMs, 1234);
    assert.deepEqual(p.recent, ['burrows-6-medium-1']);
    assert.equal(findResume(p)?.kind, 'unfinished');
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
    assert.equal(p.settings.doubleTap, false, 'settings added later get their default');
    assert.deepEqual(p.lessonsDone, []);
    assert.deepEqual(p.recent, ['classic-5-easy-1'], 'continues from the level solved last');
    assert.deepEqual(p.settings.benched, []);
    assert.equal(p.settings.celebration, 'hop');
    assert.equal(p.settings.sounds, true);
    assert.equal(p.settings.penPatterns, false);
    assert.equal(p.settings.boldLines, false);
  });

  test('corrupt or invalid data never crashes', async () => {
    const { mem, repo } = memoryRepo();
    mem.set('porcupine-pen/progress/v1', '{not json');
    assert.deepEqual((await repo.load()).games, {});
    mem.set(
      'porcupine-pen/progress/v1',
      JSON.stringify({ games: { x: { board: ['lava'], elapsedMs: 1 } }, settings: { autoX: 'yes', theme: 'lava' } }),
    );
    const p = await repo.load();
    assert.equal(p.games.x, undefined);
    assert.equal(p.settings.autoX, false);
    assert.equal(p.settings.theme, 'meadow');
  });
});

describe('challenge me', () => {
  test('harder first, then bigger, then the next mode', () => {
    assert.deepEqual(nextChallenge({ mode: 'classic', size: 6, difficulty: 'easy' }), { mode: 'classic', size: 6, difficulty: 'medium' });
    assert.deepEqual(nextChallenge({ mode: 'classic', size: 6, difficulty: 'hard' }), { mode: 'classic', size: 7, difficulty: 'hard' });
    assert.deepEqual(nextChallenge({ mode: 'classic', size: 10, difficulty: 'hard' }), { mode: 'twins', size: 9, difficulty: 'hard' });
    assert.deepEqual(nextChallenge({ mode: 'twins', size: 12, difficulty: 'hard' }), { mode: 'burrows', size: 6, difficulty: 'hard' });
    assert.equal(nextChallenge({ mode: 'burrows', size: 10, difficulty: 'hard' }), null);
  });

  test('every step from the easiest level leads to a real level', () => {
    for (const [mode, size, expected] of [['classic', 5, 16], ['twins', 9, 10], ['burrows', 6, 6]] as const) {
      let step = nextChallenge({ mode, size, difficulty: 'easy' });
      let steps = 0;
      for (; step; step = nextChallenge(step), steps++) assert.ok(levelInfo(firstUnsolvedLevelId(step, {})));
      assert.equal(steps, expected);
    }
    // From the retired 8×8 straight to 9×9.
    assert.deepEqual(nextChallenge({ mode: 'twins', size: 8, difficulty: 'medium' }), { mode: 'twins', size: 9, difficulty: 'medium' });
  });

  test('skips solved levels', () => {
    const list = { mode: 'classic', size: 6, difficulty: 'easy' } as const;
    assert.equal(firstUnsolvedLevelId(list, { 'classic-6-easy-1': {}, 'classic-6-easy-2': {} }), 'classic-6-easy-3');
  });
});

describe('calendar', () => {
  test('weeks start on Monday and hold every day once', () => {
    const weeks = monthWeeks({ year: 2026, month: 12 }); // Dec 1, 2026 is a Tuesday
    assert.deepEqual(weeks[0].slice(0, 2), [null, '2026-12-01']);
    assert.ok(weeks.every((week) => week.length === 7));
    assert.equal(weeks.flat().filter(Boolean).length, 31);
    assert.equal(monthWeeks({ year: 2028, month: 2 }).flat().filter(Boolean).length, 29);
  });

  test('moving between months crosses years', () => {
    assert.deepEqual(addMonths(monthOf('2026-12-22'), 1), { year: 2027, month: 1 });
    assert.deepEqual(addMonths({ year: 2027, month: 1 }, -1), { year: 2026, month: 12 });
    assert.equal(monthTitle({ year: 2027, month: 1 }), 'January 2027');
  });
});

describe('sharing a daily', () => {
  test('both dailies, hints and streak', () => {
    const text = dailyShareText(
      '2027-05-12',
      {
        'daily-2027-05-12': { bestMs: 97_000, hintsUsed: 0 },
        'daily-twins-2027-05-12': { bestMs: 245_000, hintsUsed: 2 },
      },
      12,
    );
    assert.equal(
      text,
      '🚷 No Plus One #142\nClassic 7×7 · 1:37 · no hints\nPlus One 9×9 · 4:05 · 2 hints\n🔥 12 days',
    );
  });

  test('says nothing about hints when they were not counted; null when unsolved', () => {
    assert.equal(
      dailyShareText('2026-12-22', { 'daily-2026-12-22': { bestMs: 60_000 } }, 1),
      '🚷 No Plus One #1\nClassic 7×7 · 1:00',
    );
    assert.equal(dailyShareText('2026-12-22', { 'daily-2026-12-21': { bestMs: 1 } }, 3), null);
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

  test('two missed days reset the current streak but keep the best', () => {
    const s = computeStreak(ids('2026-12-18', '2026-12-19'), today);
    assert.equal(s.current, 0);
    assert.equal(s.best, 2);
    assert.equal(s.freezeInDays, 0, 'a new streak starts with a freeze');
    assert.equal(s.frozen.size, 0);
  });

  test('freeze: one missed day keeps the streak but does not count', () => {
    const pending = computeStreak(ids('2026-12-19', '2026-12-20'), today);
    assert.equal(pending.current, 2);
    assert.deepEqual([...pending.frozen], ['2026-12-21']);
    assert.equal(pending.freezeInDays, 6);
    const played = computeStreak(ids('2026-12-19', '2026-12-20', '2026-12-22'), today);
    assert.equal(played.current, 3);
    assert.equal(played.best, 3);
  });

  test('freeze: a second missed day within a week breaks the streak, a week later it does not', () => {
    // 15th frozen; then the 21st (6 days later) or the 22nd (7 days later) is missed.
    const run = ids('2026-12-14', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20');
    const broken = computeStreak([...run, ...ids('2026-12-22')], today);
    assert.equal(broken.current, 1);
    assert.equal(broken.best, 6);
    const kept = computeStreak([...run, ...ids('2026-12-21', '2026-12-23')], new Date(2026, 11, 23));
    assert.equal(kept.current, 8);
    assert.deepEqual([...kept.frozen], ['2026-12-15', '2026-12-22']);
  });

  test('past dailies solved later do not count; just after midnight still does', () => {
    assert.equal(isLateDaily('daily-2026-12-21', new Date(2026, 11, 21, 23, 59)), false);
    assert.equal(isLateDaily('daily-2026-12-21', new Date(2026, 11, 22, 2, 30)), false);
    assert.equal(isLateDaily('daily-twins-2026-12-21', new Date(2026, 11, 22, 3, 1)), true);
    assert.equal(isLateDaily('classic-5-easy-1', today), false);
    const completed = { 'daily-2026-12-19': {}, 'daily-2026-12-20': { late: true }, 'daily-2026-12-21': { late: true }, 'daily-2026-12-22': {} };
    assert.equal(computeStreak(onTimeIds(completed), today).current, 1);
  });

  test('no dailies, or only future ones after a clock change', () => {
    assert.equal(computeStreak([], today).current, 0);
    assert.equal(computeStreak(ids('2027-01-05'), today).current, 0);
  });

  test('recent days end today and cross months', () => {
    const days = recentDays(ids('2026-11-30', '2026-12-02'), new Set(['2026-12-01']), new Date(2026, 11, 2), 4);
    assert.deepEqual(days.map((d) => [d.key, d.letter, d.status, d.isToday]), [
      ['2026-11-29', 'S', 'open', false],
      ['2026-11-30', 'M', 'solved', false],
      ['2026-12-01', 'T', 'frozen', false],
      ['2026-12-02', 'W', 'solved', true],
    ]);
  });

  test('month and year boundaries; non-daily ids ignored', () => {
    assert.equal(computeStreak([...ids('2026-11-30', '2026-12-01', '2026-12-02'), 'classic-5-easy-1'], today).best, 3);
    assert.equal(computeStreak(ids('2026-12-31', '2027-01-01'), new Date(2027, 0, 1)).current, 2);
  });
});

describe('unlocking', () => {
  const solved = (list: string, ...numbers: number[]) => Object.fromEntries(numbers.map((n) => [`${list}-${n}`, {}]));
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const open = (completed: object, n: number) =>
    isLevelUnlocked(completed as Record<string, unknown>, 'classic', 6, 'easy', n);

  test('levels open one after the other; solved ones stay open', () => {
    assert.deepEqual([1, 2].map((n) => open({}, n)), [true, false]);
    const some = solved('classic-6-easy', 1, 2, 9);
    assert.deepEqual([1, 2, 3, 4, 9, 10].map((n) => open(some, n)), [true, true, true, false, true, false]);
    assert.equal(open(solved('classic-6-medium', 1), 2), false, 'lists are separate');
  });

  test('Endless opens after 100 levels of the same list', () => {
    const almost = solved('classic-6-easy', ...upTo(LEVELS_TO_UNLOCK_ENDLESS - 1));
    assert.deepEqual(endlessUnlock(almost, 'classic', 6, 'easy'), { unlocked: false, solved: 99, needed: 100 });
    const enough = { ...almost, ...solved('classic-6-easy', 100, 101) };
    assert.deepEqual(endlessUnlock(enough, 'classic', 6, 'easy'), { unlocked: true, solved: 100, needed: 100 });
    assert.equal(endlessUnlock(enough, 'classic', 6, 'medium').unlocked, false);
    assert.deepEqual(closestEndless(almost, 'classic'), { size: 6, difficulty: 'easy', unlocked: false, solved: 99, needed: 100 });
    assert.equal(closestEndless(almost, 'twins').solved, 0);
  });
});

describe('continue where you left off', () => {
  const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, {}]));
  const input = (part: Partial<ResumeInput>): ResumeInput => ({ recent: [], games: {}, completed: {}, endless: {}, ...part });
  const started = (size: number) => ({ board: boardWith(size * size, [0]), elapsedMs: 5000 });
  const solvedBoard = (id: string) => {
    const puzzle = createPuzzle(resolveLevel(id)!);
    return { board: boardWith(puzzle.size ** 2, solve(puzzle, 1).firstSolution!), elapsedMs: 9000 };
  };

  test('recent: newest first, one per list, invalid ids ignored', () => {
    let recent: readonly string[] = [];
    for (const id of ['classic-6-easy-1', 'daily-2026-12-24', 'classic-6-easy-2', 'nonsense', 'daily-twins-2026-12-24']) {
      recent = addRecent(recent, id);
    }
    assert.deepEqual(recent, ['daily-twins-2026-12-24', 'classic-6-easy-2']);
    assert.equal(addRecent(recent, 'daily-twins-2026-12-24'), recent, 'unchanged when already in front');
  });

  test('an unfinished puzzle comes first, else the next level of the list', () => {
    const id = 'classic-6-easy-1';
    assert.equal(findResume(input({})), null);
    const open = findResume(input({ recent: [id], games: { [id]: started(6) } }));
    assert.deepEqual(open, { kind: 'unfinished', id, elapsedMs: 5000, label: 'Classic 6×6 · Easy · #1' });
    const solved = { recent: [id], completed: done(id), games: { [id]: solvedBoard(id) } };
    assert.deepEqual(findResume(input(solved)), { kind: 'next', id: 'classic-6-easy-2', label: 'Classic 6×6 · Easy · #2' });
    const both = { ...solved, games: { ...solved.games, 'classic-6-easy-2': started(6) } };
    assert.equal(findResume(input(both))?.kind, 'unfinished', 'the next level was already started');
  });

  test('after a solved daily, back to what was played before it', () => {
    const daily = 'daily-2026-12-24';
    const solved = { recent: [daily, 'twins-9-hard-1'], completed: done(daily), games: { [daily]: solvedBoard(daily) } };
    const resume = findResume(input(solved));
    assert.equal(resume?.kind === 'next' && resume.id, 'twins-9-hard-1');
    assert.equal(findResume(input({ ...solved, recent: [daily] })), null);
  });

  test('a finished list leads to the next difficulty; a level of the Underpass trial to its new list', () => {
    const all = done(...Array.from({ length: 1000 }, (_, i) => `classic-5-easy-${i + 1}`));
    const resume = findResume(input({ recent: ['classic-5-easy-1000'], completed: all }));
    assert.equal(resume?.kind === 'next' && resume.id, 'classic-5-medium-1');
    const burrows = findResume(input({ recent: ['burrows-1'], completed: done('burrows-6-easy-1') }));
    assert.equal(burrows?.label, 'Underpass 6×6 · Easy · #2');
  });

  test('endless: the current puzzle if started, else a new one', () => {
    const id = 'endless-classic-6-hard-5';
    const slot = (currentId: string | null) => ({ 'classic-6-hard': { currentId } });
    assert.equal(findResume(input({ recent: [id], games: { [id]: started(6) }, endless: slot(id) }))?.kind, 'unfinished');
    assert.deepEqual(findResume(input({ recent: [id], endless: slot(null) })), {
      kind: 'endless',
      mode: 'classic',
      size: 6,
      difficulty: 'hard',
      label: 'Endless · Classic 6×6 · Hard',
    });
  });
});

describe('achievements', () => {
  const day = (n: number) => new Date(2026, 0, n);
  const dailies = (from: number, to: number) =>
    Object.fromEntries(
      Array.from({ length: to - from + 1 }, (_, i) => [dailyLevelId('classic', day(from + i)), {}]),
    );
  const levels = (list: string, count: number, win: object = {}) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`${list}-${i + 1}`, win]));
  const input = (completed: RewardInput['completed'], more: Partial<RewardInput> = {}): RewardInput => ({
    completed,
    endless: {},
    lessonsDone: [],
    ...more,
  });
  const earned = (progress: RewardInput, at = day(1)) => earnedRewards(progress, at).map((r) => r.id);

  test('every character but the first, celebration and earned theme has exactly one achievement, and nothing is earned at the start', () => {
    const characters = REWARDS.filter((r) => r.kind === 'character').map((r) => r.id);
    assert.deepEqual([...characters].sort(), CHARACTER_IDS.filter((id) => id !== STARTER).sort());
    const parties = REWARDS.filter((r) => r.kind === 'celebration').map((r) => r.id);
    assert.deepEqual([...parties].sort(), CELEBRATION_IDS.filter((id) => id !== 'hop').sort());
    const themes = REWARDS.filter((r) => r.kind === 'theme').map((r) => r.id);
    assert.deepEqual([...themes].sort(), [...REWARD_THEME_IDS].sort());
    assert.equal(new Set(REWARDS.map((r) => r.id)).size, REWARDS.length, 'ids are unique');
    assert.deepEqual(earned(input({})), []);
  });

  test('each goal counts the right puzzles, one short is not enough', () => {
    const check = (id: string, almost: RewardInput, enough: RewardInput) => {
      assert.ok(!earned(almost).includes(id as never), `${id} too early`);
      assert.ok(earned(enough).includes(id as never), `${id} missing`);
    };
    const easy = (n: number, win?: object) => input(levels('classic-6-easy', n, win));
    check('riot', input({}), easy(1));
    check('magpie', easy(4), easy(5));
    check('static', easy(14), easy(15));
    check('visor', easy(99), easy(100));
    check('glitch', easy(299), easy(300));
    check('patch', easy(50, { hintsUsed: 1 }), easy(50, { hintsUsed: 0 }));
    check('unit9', easy(60), input(levels('twins-9-easy', 50)));
    check('drone', easy(60), input(levels('burrows-6-easy', 25)));
    check('oni', input(levels('classic-6-hard', 99)), input(levels('classic-6-hard', 100)));
    check('confetti', easy(149), easy(150));
    check('disco', easy(199), easy(200));
    check('fireflies', easy(120), input(levels('twins-9-easy', 100)));
    check('sunset', input(dailies(1, 14)), input(dailies(1, 15)));
    check('winter', input(dailies(1, 29)), input(dailies(1, 30)));
    check('autumn', easy(249), easy(250));
    const slot = (solved: number) => input({}, { endless: { 'classic-6-easy': { solved } } });
    check('leaves', slot(74), slot(75));
    const lessons = LESSONS.map((lesson) => lesson.id);
    assert.ok(earned(input({}, { graduated: true })).includes('filter'), 'kept when the lessons are started over');
    check('filter', input({}, { lessonsDone: lessons.slice(0, 6) }), input({}, { lessonsDone: lessons.slice(0, 7) }));
  });

  test('the Toxic theme needs the whole cyberpunk crew', () => {
    const crew = {
      ...levels('classic-6-hard', 175, { hintsUsed: 0 }),
      ...levels('twins-9-easy', 100),
      ...levels('burrows-6-easy', 24),
    };
    assert.ok(!earned(input(crew)).includes('toxic'));
    const all = input({ ...crew, 'burrows-6-easy-25': {} });
    assert.ok(earned(all).includes('toxic'));
    assert.ok(CYBER_CREW.every((id) => unlockedCharacters(all, day(1)).includes(id)));
  });

  test('the squad starts with one, grows, and always keeps someone', () => {
    assert.deepEqual(unlockedCharacters(input({}), day(1)), ['hood']);
    const three = unlockedCharacters(input(levels('classic-6-easy', 5)), day(1));
    assert.deepEqual(three, ['hood', 'riot', 'magpie']);
    assert.deepEqual([0, 1, 2, 3].map((pen) => characterFor(three, pen)), ['hood', 'riot', 'magpie', 'hood']);
    const benched = toggleBench(three, toggleBench(three, [], 'hood'), 'riot');
    assert.deepEqual(squadOf(three, benched), ['magpie']);
    assert.equal(toggleBench(three, benched, 'magpie'), benched, 'the last one stays');
    assert.deepEqual(toggleBench(three, benched, 'hood'), ['riot']);
    assert.deepEqual(squadOf(['hood'], ['hood']), ['hood']);
  });

  test('Endless counts', () => {
    const endless = (key: string, solved: number) => input({}, { endless: { [key]: { solved } } });
    assert.deepEqual(earned(endless('twins-9-hard', 50)), ['riot', 'magpie', 'static', 'unit9']);
  });

  test('a run without hints still counts when a faster run used one', () => {
    assert.ok(earned(input(levels('classic-6-easy', 50, { hintsUsed: 2, noHints: true }))).includes('patch'));
  });

  test('streak rewards are announced once, on the day that earns them', () => {
    const announced: [number, string][] = [];
    for (let n = 1; n <= 40; n++) {
      for (const reward of newRewards(input(dailies(1, n - 1)), input(dailies(1, n)), day(n))) {
        if (reward.of === 'bestStreak') announced.push([n, reward.id]);
      }
    }
    assert.deepEqual(announced, [[7, 'bones'], [30, 'blossom']]);
    assert.ok(earned(input(dailies(1, 7)), day(60)).includes('bones'), 'kept when the streak breaks');
    const late = { ...dailies(1, 6), [dailyLevelId('classic', day(7))]: { late: true } };
    assert.ok(!earned(input(late), day(8)).includes('bones'), 'a late daily is not part of a streak');
  });
});

describe('statistics', () => {
  test('empty progress', () => {
    const stats = computeStats({ completed: {}, endless: {} });
    assert.equal(stats.solved, 0);
    assert.deepEqual(stats.byMode.classic.daily, { solved: 0, bestMs: null, averageMs: null, withoutHints: 0 });
    assert.deepEqual(stats.byMode.twins.levels.map((l) => l.size), [9, 10, 11, 12]);
  });

  test('groups wins by mode, size and difficulty', () => {
    const stats = computeStats({
      completed: {
        'classic-6-easy-1': { bestMs: 10_000, hintsUsed: 0 },
        'classic-6-easy-2': { bestMs: 20_000, hintsUsed: 2 },
        'classic-6-hard-1': { bestMs: 60_000 }, // before hints were counted
        'twins-8-easy-1': { bestMs: 90_000, hintsUsed: 0 },
        'daily-2026-12-22': { bestMs: 30_000, hintsUsed: 0 },
        'daily-twins-2026-12-22': { bestMs: 50_000, hintsUsed: 1 },
        nonsense: { bestMs: 1, hintsUsed: 0 },
      },
      endless: { 'classic-7-medium': { solved: 4, bestMs: 41_000 }, 'twins-8-hard': { solved: 0, bestMs: null } },
    });
    assert.equal(stats.solved, 10, 'six known wins and four endless');
    assert.equal(stats.withoutHints, 3);
    assert.equal(stats.hintsUnknown, 1);
    const six = stats.byMode.classic.levels.find((l) => l.size === 6)!;
    assert.deepEqual(six.by.easy, { solved: 2, bestMs: 10_000, averageMs: 15_000, withoutHints: 1 });
    assert.deepEqual(six.total, { solved: 3, bestMs: 10_000, averageMs: 30_000, withoutHints: 1 });
    assert.equal(stats.byMode.classic.daily.solved, 1);
    assert.equal(stats.byMode.twins.daily.bestMs, 50_000);
    assert.deepEqual(stats.byMode.twins.levels.map((l) => l.size), [8, 9, 10, 11, 12], 'solved 8×8 levels still show');
    assert.deepEqual(stats.byMode.classic.endless, [{ size: 7, difficulty: 'medium', solved: 4, bestMs: 41_000 }]);
    assert.deepEqual(stats.byMode.twins.endless, []);
  });
});
