/**
 * Practice: every bundled position must be a fair question with a right and
 * complete answer, and the record per trick must add up.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { TRICK_IDS } from '@/core/academy';
import { resolveLevel } from '@/core/levelRegistry';
import { DRILLS } from '@/core/pool/drills';
import {
  drillStep,
  parseDrill,
  parseTricks,
  practiceRound,
  ROUND_SIZE,
  suggestedTrick,
  TOP_LEVEL,
  trickRecord,
  withHintCounted,
  withRoundPractised,
  type TrickLog,
} from '@/core/practice';
import { createPuzzle } from '@/core/puzzle';
import { solve } from '@/core/solver';

import { isFairDrill } from '../scripts/drillRules';

describe('practice positions', () => {
  for (const trick of TRICK_IDS) {
    test(`${trick}: every position asks for this trick alone, and the answer is right`, () => {
      assert.equal(DRILLS[trick].length % ROUND_SIZE, 0);
      for (const text of DRILLS[trick]) {
        const drill = parseDrill(text);
        const puzzle = createPuzzle(resolveLevel(drill.levelId)!);
        assert.equal(drill.board.length, puzzle.cellCount, text);
        assert.ok(isFairDrill(trick, puzzle, drill.board), text);
        const step = drillStep(trick, drill, false)!;
        const solution = solve(puzzle, 1).firstSolution!;
        assert.ok(step.targets.length > 0, text);
        assert.ok(step.porcupines.every((cell) => solution.includes(cell)), text);
        assert.ok(!step.marks!.some((cell) => solution.includes(cell)), text);
        for (const cell of step.targets) assert.equal(solution.includes(cell), step.action === 'place', text);
      }
    });
  }

  test('each round has five new positions, and the first two show where to look', () => {
    const first = practiceRound('fence', 0);
    assert.equal(first.length, ROUND_SIZE);
    assert.deepEqual(first.map((step) => !!step.searchFirst), [false, false, true, true, true]);
    assert.notEqual(practiceRound('fence', 1)[0].levelId, first[0].levelId);
    const rounds = DRILLS.fence.length / ROUND_SIZE;
    assert.equal(practiceRound('fence', rounds)[0].levelId, first[0].levelId, 'starts over at the end');
  });
});

describe('trick records', () => {
  const hints = (log: TrickLog, trick: (typeof TRICK_IDS)[number], n: number) =>
    Array.from({ length: n }).reduce<TrickLog>((now) => withHintCounted(now, trick), log);

  test('practice is suggested after three hints, for the trick that needed most, and practising clears it', () => {
    const two = hints({}, 'fence', 2);
    assert.equal(suggestedTrick(two), null);
    const log = hints(hints(two, 'fence', 1), 'no-room', 5);
    assert.equal(suggestedTrick(log), 'no-room');
    assert.equal(suggestedTrick(withRoundPractised(log, 'no-room', 0)), 'fence');
  });

  test('four clean positions move up a level, fewer never move down', () => {
    let log = withRoundPractised({}, 'fence', 3);
    assert.equal(trickRecord(log, 'fence').level, 0);
    for (let i = 0; i < TOP_LEVEL + 2; i++) log = withRoundPractised(log, 'fence', 4);
    assert.equal(trickRecord(log, 'fence').level, TOP_LEVEL);
    log = withRoundPractised(log, 'fence', 0);
    assert.deepEqual(trickRecord(log, 'fence'), { hints: 0, rounds: TOP_LEVEL + 4, level: TOP_LEVEL });
  });

  test('saved records are read back, and broken ones ignored', () => {
    const log = withRoundPractised(hints({}, 'fence', 2), 'no-room', 5);
    assert.deepEqual(parseTricks(JSON.parse(JSON.stringify(log))), log);
    assert.deepEqual(parseTricks({ fence: { hints: 'x', rounds: -1, level: 99 }, nope: {}, 'no-room': 3 }), {
      fence: { hints: 0, rounds: 0, level: TOP_LEVEL },
    });
    assert.deepEqual(parseTricks(undefined), {});
  });
});
