/** Assembles the collision map from the painted world and the hand-placed layout. */
import world from '../generated/world.json' with { type: 'json' };
import { BUILDINGS, CELL, DECOR, NPCS, OBJECTS } from '../content/world.ts';
import { CollisionMap, type Box } from './collision.ts';

/** The ground something takes up, given the middle of its base. */
export const footprint = (o: { x: number; y: number; solidW: number; solidH: number }): Box => ({ x: o.x - o.solidW / 2, y: o.y - o.solidH, w: o.solidW, h: o.solidH });

/** The feet of anyone who walks, relative to the point they stand on. */
export const FEET = { w: 11, h: 6 };
export const feetAt = (x: number, y: number): Box => ({ x: x - FEET.w / 2, y: y - FEET.h, w: FEET.w, h: FEET.h });

/** Where the people who never leave their post stand. Directions lead round them; those who stroll move out of the way. */
export const POSTED: readonly Box[] = NPCS.filter((n) => !n.wander).map((n) => feetAt(n.x, n.y));

export function buildCollisionMap(): CollisionMap {
  const boxes = [...BUILDINGS, ...OBJECTS, ...DECOR].filter((o) => o.solidW > 0).map(footprint);
  for (const [x, y, w, h] of world.blockers) boxes.push({ x: x!, y: y!, w: w!, h: h! });
  return new CollisionMap(world.solid, CELL, boxes);
}
