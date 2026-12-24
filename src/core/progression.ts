/** Mission rules: what the player should do next and which doors would open. Pure functions of the flags. */
import { ROOMS, type RoomInfo } from '../content/rooms.ts';
import { AREA_NAMES, type BuildingId, type NpcId, type RoomId } from '../content/world.ts';

export type Flags = ReadonlySet<string>;
export const metFlag = (npc: string) => `met:${npc}`;
export const solvedFlag = (room: RoomId) => `solved:${room}`;

/** Raised the first time the player walks into a case building. */
export const arrivedFlag = (room: RoomId) => `inside:${room}`;

/** The victory is owed from the moment the last case closes until it has been watched, so a reload in between cannot lose it. */
export const ENDING_DUE = 'ending:due', ENDING_SEEN = 'ending:seen';
export const endingOwed = (flags: Flags): boolean => flags.has(ENDING_DUE) && !flags.has(ENDING_SEEN);

export type RoomStatus = 'locked' | 'open' | 'solved';
export function roomStatus(id: RoomId, flags: Flags): RoomStatus {
  if (flags.has(solvedFlag(id))) return 'solved';
  const i = ROOMS.findIndex((r) => r.id === id);
  // The first case is open from the moment the player lands, so nobody can be stuck outside it.
  if (i === 0) return 'open';
  return flags.has(solvedFlag(ROOMS[i - 1]!.id)) ? 'open' : 'locked';
}
export const previousRoom = (id: RoomId): RoomInfo | undefined => ROOMS[ROOMS.findIndex((r) => r.id === id) - 1];

export type Target = { npc: NpcId } | { building: BuildingId };
export interface Objective { title: string; detail: string; targets: Target[] }
export function objective(flags: Flags): Objective {
  if (!flags.has('briefed')) return { title: 'Report for duty', detail: 'Find Chief Brandt outside CYBERMINE Headquarters.', targets: [{ npc: 'chief' }] };
  const next = ROOMS.find((r) => !flags.has(solvedFlag(r.id)));
  if (!next) return { title: 'Island secured', detail: 'Every case is closed. Look around: people will want to thank you.', targets: [] };
  if (!next.built) return { title: `Case ${next.number}: ${next.name}`, detail: 'You have the key, but this case is still being built.', targets: [{ building: next.id }] };
  return { title: `Case ${next.number}: ${next.name}`, detail: `The door is open. Look for ${next.landmark} in ${AREA_NAMES[next.area]}.`, targets: [{ building: next.id }] };
}
