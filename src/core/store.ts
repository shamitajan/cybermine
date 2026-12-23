/** Single source of truth for everything the world and the interface share. */
import { AREA_NAMES, type BiomeId, type RoomId } from '../content/world.ts';
import { OBJECT_SCRIPTS, NPC_SCRIPTS } from '../content/dialogue.ts';
import { advance, begin, choose, moveCursor, type DialogueState, type Script, type Step } from './dialogue.ts';
import { emit } from './events.ts';
import { emptySave, loadSave, writeSave } from './storage.ts';

export type Mode = 'loading' | 'title' | 'intro' | 'play';
export type Overlay = 'menu' | 'map' | null;
export interface Prompt { verb: string; label: string }
export interface GameState {
  mode: Mode;
  overlay: Overlay;
  dialogue: DialogueState | null;
  room: RoomId | null;
  prompt: Prompt | null;
  area: BiomeId | null;
  caption: string | null;
  flags: ReadonlySet<string>;
  areas: ReadonlySet<string>;
  position: { x: number; y: number } | null;
  muted: boolean;
  /** Screen pixels per art pixel, so the interface matches the world. */
  scale: number;
  loadProgress: number;
}

const saved = loadSave();
let state: GameState = {
  mode: 'loading', overlay: null, dialogue: null, room: null, prompt: null, area: null, caption: null,
  flags: new Set(saved.flags), areas: new Set(saved.areas), position: saved.position, muted: saved.muted, scale: 3, loadProgress: 0,
};
const listeners = new Set<() => void>();

export const getState = (): GameState => state;
export function setState(patch: Partial<GameState>): void {
  state = { ...state, ...patch };
  for (const l of [...listeners]) l();
}
export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function persist(): void {
  const { flags, areas, position, muted } = state;
  writeSave({ version: 1, flags: [...flags], areas: [...areas], position, muted });
}
export const hasSave = (): boolean => state.flags.has('arrived');
/** True when the player should be able to walk. */
export const worldHasFocus = (): boolean => state.mode === 'play' && !state.dialogue && !state.room && !state.overlay;

export function raise(...names: string[]): void {
  const fresh = names.filter((n) => !state.flags.has(n));
  if (!fresh.length) return;
  setState({ flags: new Set([...state.flags, ...fresh]) });
  persist();
}
export function resetProgress(): void {
  const blank = emptySave();
  setState({ flags: new Set(), areas: new Set(), position: blank.position, area: null, dialogue: null, room: null, overlay: null, prompt: null });
}

function openScript(script: Script | undefined, extra: string[] = []): void {
  const dialogue = script ? begin(script, state.flags) : null;
  if (!dialogue) return;
  setState({ dialogue: { ...dialogue, pending: [...dialogue.pending, ...extra] }, prompt: null });
}
export const talkTo = (npc: string): void => openScript(NPC_SCRIPTS[npc as keyof typeof NPC_SCRIPTS], [`met:${npc}`]);
export const inspect = (object: string): void => openScript(OBJECT_SCRIPTS[object as keyof typeof OBJECT_SCRIPTS], [`seen:${object}`]);

function apply(step: Step): void {
  setState({ dialogue: step.state });
  raise(...step.raised);
}
export const advanceDialogue = (): void => { if (state.dialogue) apply(advance(state.dialogue)); };
export const chooseTopic = (i: number): void => { if (state.dialogue) { emit('sound', 'select'); apply(choose(state.dialogue, i)); } };
export const moveTopicCursor = (by: number): void => { if (state.dialogue?.choosing) { emit('sound', 'blip'); setState({ dialogue: moveCursor(state.dialogue, by) }); } };

export function enterArea(area: BiomeId): void {
  if (area === state.area) return;
  setState({ area, areas: new Set([...state.areas, area]) });
}
export const areaLabel = (a: BiomeId): string => AREA_NAMES[a];
export function setMuted(muted: boolean): void { setState({ muted }); persist(); }
