import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACHIEVEMENTS } from '../../src/content/achievements.ts';
import { ROOMS } from '../../src/content/rooms.ts';
import { AREA_NAMES, BUILDINGS, CELL, NPCS, PLAYER_START, WORLD_H, WORLD_W } from '../../src/content/world.ts';
import { guideTo, missionPlaces, placeOf, sector } from '../../src/core/navigation.ts';
import { metFlag, objective, solvedFlag } from '../../src/core/progression.ts';
import { better, explorationScore, rankOf, totalScore } from '../../src/core/score.ts';
import { parseSave } from '../../src/core/storage.ts';
import { RouteFinder } from '../../src/game/route.ts';
import { slide } from '../../src/game/collision.ts';
import { POSTED, buildCollisionMap, feetAt } from '../../src/game/solids.ts';

test('compass sectors run clockwise from north', () => {
  assert.deepEqual([[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, y]) => sector(x!, y!, 8)), [0, 2, 4, 6]);
  assert.equal(sector(1, -1, 16), 2);
  assert.equal(sector(-0.01, -1, 16), 0);
});
test('a chosen destination overrides the mission, which otherwise picks the nearest step', () => {
  const none = new Set<string>();
  assert.equal(guideTo(null, none, PLAYER_START)!.label, 'Chief Brandt');
  assert.equal(guideTo('vault', none, PLAYER_START)!.label, 'Case 06: The AI Vault');
  const briefed = new Set(['briefed']);
  assert.equal(missionPlaces(briefed).length, 1);
  assert.equal(guideTo(null, briefed, PLAYER_START)!.label, 'Case 01: The Inbox');
});
/** What the arrow keys can do about a compass bearing: eight directions, not sixteen. */
function byKeys(dx: number, dy: number): [number, number] {
  const b = sector(dx, dy, 16), turn = ((b % 4 === 0 ? b / 2 : Math.floor(b / 4) * 2 + 1) * Math.PI) / 4;
  return [Math.round(Math.sin(turn) * 100) / 100, Math.round(-Math.cos(turn) * 100) / 100];
}
test('following the compass on foot really arrives, from the dock and from every door, without being stopped by anyone', () => {
  const map = buildCollisionMap(), routes = new RouteFinder(map, WORLD_W, WORLD_H, CELL, POSTED);
  const straight = (dx: number, dy: number): [number, number] => { const d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
  for (const step of [straight, byKeys]) for (const start of [PLAYER_START, ...BUILDINGS.map((b) => placeOf(b.id))]) for (const b of BUILDINGS) {
    const goal = placeOf(b.id);
    routes.aim(goal.x, goal.y);
    let { x, y } = start, last = Infinity;
    const first = routes.from(x, y)!;
    assert.ok(first.distance >= Math.hypot(goal.x - x, goal.y - y) - 1, 'a walk is never shorter than a straight line');
    for (let i = 0; i < 4000 && Math.hypot(goal.x - x, goal.y - y) > 14; i++) {
      const w = routes.from(x, y)!, [dx, dy] = step(w.dx, w.dy);
      const feet = feetAt(x, y), to = slide(map, feet, dx * 2, dy * 2, POSTED);
      x = to.x + feet.w / 2; y = to.y + feet.h;
      last = w.distance;
    }
    assert.ok(Math.hypot(goal.x - x, goal.y - y) <= 14, `lost on the way to ${b.id}, ${Math.round(last)}px left at ${Math.round(x)},${Math.round(y)}`);
  }
});
test('the compass has an answer everywhere the player can stand', () => {
  const map = buildCollisionMap(), routes = new RouteFinder(map, WORLD_W, WORLD_H, CELL, POSTED), goal = placeOf('cipher');
  routes.aim(goal.x, goal.y);
  const seen = new Set<number>([PLAYER_START.y * WORLD_W + PLAYER_START.x]);
  for (const i of seen) for (const d of [2, -2, 2 * WORLD_W, -2 * WORLD_W]) if (!seen.has(i + d) && !map.blocked(feetAt((i + d) % WORLD_W, Math.floor((i + d) / WORLD_W)))) seen.add(i + d);
  assert.ok(seen.size > 100_000);
  const lost = [...seen].filter((i) => !routes.from(i % WORLD_W, Math.floor(i / WORLD_W))).map((i) => `${i % WORLD_W},${Math.floor(i / WORLD_W)}`);
  assert.deepEqual(lost, []);
});
test('scores add up and a replay never lowers a record', () => {
  assert.equal(explorationScore(new Set(['met:pip', 'seen:loom', 'briefed']), new Set(['plaza'])), 25);
  const low = { score: 50, max: 100, hints: 2, mistakes: 3 }, high = { score: 92, max: 100, hints: 0, mistakes: 0 };
  assert.equal(better(high, low), high); assert.equal(better(low, high), high); assert.equal(better(undefined, low), low);
  assert.deepEqual([rankOf(low), rankOf(high)], ['Bronze', 'Gold']);
  assert.equal(totalScore(new Set(), new Set(), { inbox: high }), 92);
});
test('every achievement can be earned and none is free', () => {
  const nothing = { flags: new Set<string>(), areas: new Set<string>(), results: {} };
  for (const a of ACHIEVEMENTS) assert.equal(a.earned(nothing), false, a.id);
  assert.ok(ACHIEVEMENTS.find((a) => a.id === 'listener')!.earned({ ...nothing, flags: new Set(NPCS.map((n) => metFlag(n.id))) }));
  assert.ok(ACHIEVEMENTS.find((a) => a.id === 'cartographer')!.earned({ ...nothing, areas: new Set(Object.keys(AREA_NAMES)) }));
});
test('a Stage 1 save carries straight over', () => {
  const s = parseSave('{"version":1,"flags":["arrived","briefed"],"areas":["plaza"],"position":{"x":640,"y":580},"muted":true}');
  assert.deepEqual([s.version, s.flags, s.areas, s.position, s.muted, s.destination, s.results], [2, ['arrived', 'briefed'], ['plaza'], { x: 640, y: 580 }, true, null, {}]);
});
test('bad destinations and results in a save are dropped', () => {
  const s = parseSave('{"version":2,"destination":"moon","results":{"inbox":{"score":"x"},"cipher":{"score":1,"max":2,"hints":0,"mistakes":0},"hq":{"score":1,"max":2,"hints":0,"mistakes":0}}}');
  assert.equal(s.destination, null);
  assert.deepEqual(Object.keys(s.results), ['cipher']);
});
test('the mission always points somewhere until the island is secured', () => {
  const f = new Set(['briefed', 'ready', ...ROOMS.map((r) => metFlag(r.keeper))]);
  for (const r of ROOMS) { assert.deepEqual(objective(f).targets, [{ building: r.id }]); f.add(solvedFlag(r.id)); }
  assert.deepEqual(objective(f).targets, []);
});
