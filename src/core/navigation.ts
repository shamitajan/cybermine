/** Where the player is being guided, and why. Pure functions. */
import { CAST } from '../content/dialogue.ts';
import { roomById } from '../content/rooms.ts';
import { NPCS, doorOf, type BuildingId } from '../content/world.ts';
import { objective, type Flags } from './progression.ts';

export interface Place { x: number; y: number; label: string }
export interface Nav {
  /** Which way the player faces: 0 is north, then clockwise in eighths of a turn. */
  heading: number;
  /** Which way to go: 0 is north, then clockwise in sixteenths. Null when there is nowhere to go. */
  bearing: number | null;
  /** Walking distance in paces. */
  paces: number;
  label: string;
}

export function buildingLabel(id: BuildingId): string {
  if (id === 'hq') return 'Headquarters';
  const r = roomById(id);
  return `Case ${r.number}: ${r.name}`;
}
export function placeOf(id: BuildingId): Place {
  const d = doorOf(id);
  return { x: d.x, y: d.y + 7, label: buildingLabel(id) };
}

/** Every spot that would move the mission forward. */
export function missionPlaces(flags: Flags): Place[] {
  return objective(flags).targets.map((t) => {
    if ('building' in t) return placeOf(t.building);
    const n = NPCS.find((e) => e.id === t.npc)!;
    return { x: n.x, y: n.y, label: CAST[t.npc]!.name };
  });
}
/** The player's own choice wins; otherwise the nearest step of the mission. */
export function guideTo(destination: BuildingId | null, flags: Flags, from: { x: number; y: number }): Place | null {
  if (destination) return placeOf(destination);
  const d = (p: Place) => Math.hypot(p.x - from.x, p.y - from.y);
  return missionPlaces(flags).sort((a, b) => d(a) - d(b))[0] ?? null;
}

/** Compass sector of a direction, clockwise from north. */
export function sector(dx: number, dy: number, parts: 8 | 16): number {
  const turn = Math.atan2(dx, -dy) / (Math.PI * 2);
  return ((Math.round(turn * parts) % parts) + parts) % parts;
}
const NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const headingName = (i: number): string => NAMES[i]!;
export const bearingName = (i: number): string => NAMES[Math.round(i / 2) % 8]!;
