/** Mission rules: what the player should do next and which doors would open. Pure functions of the flags. */
import { ROOMS, type RoomInfo } from '../content/rooms.ts';
import type { RoomId } from '../content/world.ts';

export type Flags = ReadonlySet<string>;
export const metFlag = (npc: string) => `met:${npc}`;
export const solvedFlag = (room: RoomId) => `solved:${room}`;

export type RoomStatus = 'locked' | 'open' | 'solved';
export function roomStatus(id: RoomId, flags: Flags): RoomStatus {
  if (flags.has(solvedFlag(id))) return 'solved';
  const i = ROOMS.findIndex((r) => r.id === id);
  if (i === 0) return flags.has('ready') ? 'open' : 'locked';
  return flags.has(solvedFlag(ROOMS[i - 1]!.id)) ? 'open' : 'locked';
}
export const previousRoom = (id: RoomId): RoomInfo | undefined => ROOMS[ROOMS.findIndex((r) => r.id === id) - 1];
export const keepersMet = (flags: Flags) => ROOMS.filter((r) => flags.has(metFlag(r.keeper)));

export interface Objective { title: string; detail: string }
export function objective(flags: Flags): Objective {
  if (!flags.has('briefed')) return { title: 'Report for duty', detail: 'Find Chief Brandt outside CYBERMINE Headquarters.' };
  const met = keepersMet(flags).length;
  if (met < ROOMS.length) return { title: 'Walk the crime scene', detail: `Question the keeper of each locked building. ${met} of ${ROOMS.length} done.` };
  if (!flags.has('ready')) return { title: 'Report back', detail: 'Tell Chief Brandt what the keepers saw.' };
  return { title: 'Case 01: The Inbox', detail: 'The first door is open in Postbell Meadow, west of Headquarters.' };
}
