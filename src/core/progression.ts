/** Mission rules: what the player should do next and which doors would open. Pure functions of the flags. */
import { ROOMS, type RoomInfo } from '../content/rooms.ts';
import { AREA_NAMES, type BuildingId, type NpcId, type RoomId } from '../content/world.ts';

export type Flags = ReadonlySet<string>;
export const metFlag = (npc: string) => `met:${npc}`;
export const solvedFlag = (room: RoomId) => `solved:${room}`;

/** Raised the first time the player walks into a case building. */
export const arrivedFlag = (room: RoomId) => `inside:${room}`;

export type RoomStatus = 'locked' | 'open' | 'solved';
export function roomStatus(id: RoomId, flags: Flags): RoomStatus {
  if (flags.has(solvedFlag(id))) return 'solved';
  const i = ROOMS.findIndex((r) => r.id === id);
  if (i === 0) return flags.has('ready') ? 'open' : 'locked';
  return flags.has(solvedFlag(ROOMS[i - 1]!.id)) ? 'open' : 'locked';
}
export const previousRoom = (id: RoomId): RoomInfo | undefined => ROOMS[ROOMS.findIndex((r) => r.id === id) - 1];
export const keepersMet = (flags: Flags) => ROOMS.filter((r) => flags.has(metFlag(r.keeper)));

export type Target = { npc: NpcId } | { building: BuildingId };
export interface Objective { title: string; detail: string; targets: Target[] }
export function objective(flags: Flags): Objective {
  if (!flags.has('briefed')) return { title: 'Report for duty', detail: 'Find Chief Brandt outside CYBERMINE Headquarters.', targets: [{ npc: 'chief' }] };
  const met = keepersMet(flags);
  if (met.length < ROOMS.length) {
    return { title: 'Walk the crime scene', detail: `Question the keeper of each locked building. ${met.length} of ${ROOMS.length} done.`, targets: ROOMS.filter((r) => !met.includes(r)).map((r) => ({ npc: r.keeper })) };
  }
  if (!flags.has('ready')) return { title: 'Report back', detail: 'Tell Chief Brandt what the keepers saw.', targets: [{ npc: 'chief' }] };
  const next = ROOMS.find((r) => !flags.has(solvedFlag(r.id)));
  if (!next) return { title: 'Island secured', detail: 'Every case is closed.', targets: [] };
  if (!next.built) return { title: `Case ${next.number}: ${next.name}`, detail: 'The lock is released. This case opens in the next chapter of CYBERMINE.', targets: [{ building: next.id }] };
  return { title: `Case ${next.number}: ${next.name}`, detail: `The door is open in ${AREA_NAMES[next.area]}. ${next.topic}.`, targets: [{ building: next.id }] };
}
