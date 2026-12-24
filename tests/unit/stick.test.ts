import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lean } from '../../src/core/stick.ts';

test('a resting thumb does not walk the player', () => {
  assert.deepEqual(lean(0, 0, 50), { x: 0, y: 0, run: false });
  assert.deepEqual(lean(6, -6, 50), { x: 0, y: 0, run: false });
});
test('every direction walks at the same speed, however far the thumb went', () => {
  for (const [x, y] of [[20, 0], [-40, 30], [3, 60], [500, -500]] as const) {
    const to = lean(x, y, 50);
    assert.ok(Math.abs(Math.hypot(to.x, to.y) - 1) < 1e-9);
    assert.equal(Math.sign(to.x), Math.sign(x));
    assert.equal(Math.sign(to.y), Math.sign(y));
  }
});
test('pulling past the rim runs', () => {
  assert.equal(lean(50, 0, 50).run, false);
  assert.equal(lean(70, 0, 50).run, true);
});
