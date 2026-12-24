/** What a case must provide. Each lives in its own folder and plugs in through registry.ts. */
import type { Script } from '../core/dialogue.ts';
import type { RoomId } from '../content/world.ts';

export interface RoomObject {
  id: string;
  sprite: string;
  /** Centre of the base, in room pixels. Things hung on a wall use the floor below them. */
  x: number;
  y: number;
  solidW: number;
  solidH: number;
  /** How far above its base the sprite hangs. */
  lift?: number;
  /** Leave out verb and label for scenery that cannot be used. */
  verb?: string;
  label?: string;
  top?: number;
  reach?: number;
}
export interface RoomLayout {
  w: number;
  h: number;
  /** Where people can walk. */
  floor: { x: number; y: number; w: number; h: number };
  door: { x: number; y: number };
  objects: RoomObject[];
  helper: { id: string; x: number; y: number; facing: 'down' | 'left' | 'right' };
  /** Warm or cold light, as a tint for lamps. */
  /** Something small that keeps dropping in. */
  falling?: { sprite: string; x: number; spread: number; from: number; to: number; every: number };
  glows: { x: number; y: number; tint: number; scale: number; alpha: number }[];
}
/** What the player is told after an action, and the state it leaves behind. */
export interface Outcome<S> { state: S; ok: boolean; title: string; text: string; points: number }

/** What using something in the room leads to. `saved` replaces the work in progress when it has changed. */
export interface Use { saved?: unknown; talk?: Script; panel?: string }
export interface Challenge {
  id: RoomId;
  layout: RoomLayout;
  /** Lines spoken the first time the player walks in. */
  arrival: Script;
  use: (object: string, saved: unknown) => Use;
  helper: (saved: unknown) => Script;
  /** One line for the strip at the top of the room. */
  goal: (saved: unknown) => string;
  /** Sprites that change once something has happened, by object. */
  sprite?: (object: string, saved: unknown) => string | undefined;
  lessons: string[];
  /** `button` replaces the words on the way out, for an ending that leads somewhere. */
  closing: { headline: string; text: string; button?: string };
}
