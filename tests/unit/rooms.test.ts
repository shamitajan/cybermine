import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHALLENGES } from '../../src/challenges/registry.ts';
import { CAST } from '../../src/content/dialogue.ts';
import { ROOMS } from '../../src/content/rooms.ts';
import { overlaps } from '../../src/game/collision.ts';
import { feetAt, footprint } from '../../src/game/solids.ts';

test('every room marked as built has a case behind it, and no other does', () => {
  assert.deepEqual(ROOMS.filter((r) => r.built).map((r) => r.id), Object.keys(CHALLENGES));
});
for (const c of Object.values(CHALLENGES)) {
  test(`${c.id}: everything in the room can be reached on foot from the door`, () => {
    const { floor: f, door, objects, helper } = c.layout;
    const boxes = [...objects.filter((o) => o.solidW).map(footprint), feetAt(helper.x, helper.y)];
    const free = (x: number, y: number) => { const b = feetAt(x, y); return b.x >= f.x && b.y >= f.y && b.x + b.w <= f.x + f.w && b.y + b.h <= f.y + f.h && !boxes.some((o) => overlaps(o, b)); };
    const seen = new Set<string>(), queue: [number, number][] = [[door.x, door.y - 4]];
    assert.ok(free(door.x, door.y - 4), 'the way in is clear');
    while (queue.length) {
      const [x, y] = queue.pop()!;
      if (seen.has(`${x},${y}`) || !free(x, y)) continue;
      seen.add(`${x},${y}`);
      queue.push([x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]);
    }
    const spots = [...seen].map((s) => s.split(',').map(Number) as [number, number]);
    const near = (x: number, y: number, reach: number) => spots.some(([a, b]) => Math.hypot(a - x, b - 3 - y) <= reach - 1);
    for (const o of objects) if (o.verb) assert.ok(near(o.x, o.y - o.solidH / 2, o.reach ?? 26), o.id);
    assert.ok(near(helper.x, helper.y, 25), helper.id);
  });
  test(`${c.id}: everything answers when used, and only known people speak`, () => {
    for (const o of c.layout.objects) if (o.verb) { const u = c.use(o.id, undefined); assert.ok(u.panel || u.talk?.[0]?.lines.length, o.id); }
    for (const l of [...c.arrival, ...c.helper(undefined)].flatMap((s) => [...s.lines, ...(s.topics ?? []).flatMap((t) => t.lines)])) assert.ok(CAST[l.who], l.who);
    assert.ok(c.goal(undefined).length > 0 && c.goal(undefined).length < 70);
  });
}
