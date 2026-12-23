/** Scoring. Totals are always worked out from what the player has done, so they cannot drift. */
import type { RoomId } from '../content/world.ts';
import type { Flags } from './progression.ts';

export interface Result { score: number; max: number; hints: number; mistakes: number }
export type Results = Partial<Record<RoomId, Result>>;

export const POINTS = { area: 10, person: 10, object: 5 };

export function explorationScore(flags: Flags, areas: ReadonlySet<string>): number {
  let n = areas.size * POINTS.area;
  for (const f of flags) n += f.startsWith('met:') ? POINTS.person : f.startsWith('seen:') ? POINTS.object : 0;
  return n;
}
export const totalScore = (flags: Flags, areas: ReadonlySet<string>, results: Results): number =>
  explorationScore(flags, areas) + Object.values(results).reduce((n, r) => n + r.score, 0);

export type Rank = 'Gold' | 'Silver' | 'Bronze';
export const rankOf = (r: Result): Rank => (r.score / r.max >= 0.9 ? 'Gold' : r.score / r.max >= 0.7 ? 'Silver' : 'Bronze');
/** Replaying a case can only improve the record. */
export const better = (a: Result | undefined, b: Result): Result => (a && a.score >= b.score ? a : b);
