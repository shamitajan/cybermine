import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CollisionMap, slide } from '../../src/game/collision.ts';
import { buildCollisionMap, feetAt } from '../../src/game/solids.ts';
import { BUILDINGS, NPCS, OBJECTS, PLAYER_START } from '../../src/content/world.ts';

const room = () => new CollisionMap(['########', '#......#', '#......#', '#......#', '########'], 8);

test('walls stop a mover and let it slide', () => {
  const m = room();
  const r = slide(m, { x: 10, y: 10, w: 8, h: 6 }, -20, 4);
  assert.ok(r.x >= 8 && r.x < 10.01);
  assert.ok(Math.abs(r.y - 14) < 0.01);
});
test('fast movement never tunnels through a wall', () => {
  const r = slide(room(), { x: 20, y: 16, w: 8, h: 6 }, 500, 0);
  assert.ok(r.x + 8 <= 56.001);
});
test('a corner nudges the mover round instead of sticking', () => {
  const m = new CollisionMap(['........', '........', '........', '........'], 8, [{ x: 30, y: 0, w: 8, h: 12 }]);
  let p = { x: 18, y: 9 };
  for (let i = 0; i < 60; i++) p = slide(m, { ...p, w: 8, h: 6 }, 1, 0);
  assert.ok(p.x > 40, `stuck at ${p.x}`);
});
test('outside the map is solid', () => assert.ok(room().blocked({ x: -20, y: 10, w: 4, h: 4 })));

test('every person, object and door can be reached on foot from the dock', () => {
  const m = buildCollisionMap(), S = 4;
  const start = [PLAYER_START.x / S, PLAYER_START.y / S] as const;
  assert.ok(!m.blocked(feetAt(PLAYER_START.x, PLAYER_START.y)), 'the player starts inside something');
  const seen = new Set([start.join()]), queue: (readonly [number, number])[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const n = [x + dx, y + dy] as const, k = n.join();
      if (seen.has(k) || m.blocked(feetAt(n[0] * S, n[1] * S))) continue;
      seen.add(k); queue.push(n);
    }
  }
  const reach = (x: number, y: number, r: number) => queue.some(([a, b]) => Math.hypot(a * S - x, b * S - 3 - y) < r);
  for (const n of NPCS) assert.ok(reach(n.x, n.y, 22), `${n.id} is unreachable`);
  for (const b of BUILDINGS) assert.ok(reach(b.x, b.y + 4, 16), `the ${b.id} door is unreachable`);
  for (const o of OBJECTS) assert.ok(reach(o.x, o.y - o.solidH / 2, o.id === 'crystal' ? 36 : o.id === 'boat' ? 44 : 20), `${o.id} is unreachable`);
});
test('nobody is standing inside something solid', () => {
  const m = buildCollisionMap();
  for (const n of NPCS) assert.ok(!m.blocked(feetAt(n.x, n.y)), `${n.id} is stuck`);
});
test('easing round a person never pushes the player inside the lamp beside them', () => {
  const lamp = { x: 40, y: 40, w: 6, h: 5 }, map = new CollisionMap(Array(12).fill('............'), 8, [lamp]), away = [[0, -1], [0, 1], [1, 0], [-1, 0]] as const;
  for (const [dx, dy] of away) for (let gx = -22; gx <= 22; gx += 1.7) for (let gy = -16; gy <= 16; gy += 1.3) {
    const person = { x: lamp.x + gx, y: lamp.y + gy, w: 11, h: 6 };
    for (let x = 22; x < 54; x += 1.1) for (let y = 28; y < 52; y += 0.9) {
      const from = { x, y, w: 11, h: 6 };
      if (map.blocked(from, [person])) continue;
      const to = slide(map, from, dx * 2, dy * 2, [person]);
      assert.equal(map.blocked({ ...from, ...to }, [person]), false, `from ${x.toFixed(1)},${y.toFixed(1)} going ${dx},${dy}, person at ${person.x.toFixed(1)},${person.y.toFixed(1)}`);
    }
  }
});
