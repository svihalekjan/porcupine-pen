/**
 * Pinch-to-zoom on the board.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { MAX_ZOOM, NO_ZOOM, pinch, toBoard, type TwoFingers } from '@/core/zoom';

const SIDE = 360;
const fingers = (x: number, y: number, apart: number): TwoFingers => [
  { x: x - apart / 2, y },
  { x: x + apart / 2, y },
];

describe('board zoom', () => {
  test('spreading two fingers zooms in on what is between them', () => {
    const zoom = pinch(NO_ZOOM, fingers(200, 150, 80), fingers(200, 150, 160), SIDE);
    assert.equal(zoom.scale, 2);
    assert.deepEqual(toBoard(zoom, { x: 200, y: 150 }), { x: 200, y: 150 });
    // 40 to the right on the screen is 20 on the board.
    assert.deepEqual(toBoard(zoom, { x: 240, y: 150 }), { x: 220, y: 150 });
  });

  test('moving two fingers together shifts the board', () => {
    const start = pinch(NO_ZOOM, fingers(180, 180, 80), fingers(180, 180, 160), SIDE);
    const moved = pinch(start, fingers(180, 180, 100), fingers(150, 200, 100), SIDE);
    assert.deepEqual(moved, { scale: 2, x: start.x - 30, y: start.y + 20 });
  });

  test('the board always fills its square', () => {
    for (const [x, y] of [[0, 0], [360, 360], [0, 360], [180, 20]]) {
      for (const apart of [1, 60, 130, 1000]) {
        for (const drift of [-500, 0, 500]) {
          const { scale, ...offset } = pinch(NO_ZOOM, fingers(x, y, 100), fingers(x + drift, y - drift, apart), SIDE);
          assert.ok(scale >= 1 && scale <= MAX_ZOOM);
          for (const value of [offset.x, offset.y]) assert.ok(value <= 0 && value + SIDE * scale >= SIDE - 1e-6);
        }
      }
    }
  });

  test('pinching in all the way shows the whole board again', () => {
    const start = pinch(NO_ZOOM, fingers(300, 40, 80), fingers(300, 40, 200), SIDE);
    assert.deepEqual(pinch(start, fingers(100, 100, 200), fingers(100, 100, 20), SIDE), NO_ZOOM);
  });
});
