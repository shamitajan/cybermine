/** Single source of truth for everything the world and the interface share. */
import { ACHIEVEMENTS } from '../content/achievements.ts';
import { NPC_SCRIPTS, OBJECT_SCRIPTS } from '../content/dialogue.ts';
import { AREA_NAMES, type BiomeId, type BuildingId, type RoomId } from '../content/world.ts';
import { advance, begin, choose, moveCursor, type DialogueState, type Script, type Step } from './dialogue.ts';
import { emit } from './events.ts';
import type { Nav } from './navigation.ts';
import { ENDING_DUE, solvedFlag } from './progression.ts';
import { better, type Result, type Results } from './score.ts';
import { emptySave, loadSave, writeSave, type SoundLevels } from './storage.ts';

export type Mode = 'loading' | 'title' | 'intro' | 'play';
export type Overlay = 'menu' | 'map' | 'casefile' | 'sound' | null;
export interface Prompt { verb: string; label: string }
export interface Toast { id: number; icon: string; title: string; text: string }
export interface GameState {
  mode: Mode;
  /** The island, or the case building the player is inside. */
  place: 'island' | RoomId;
  overlay: Overlay;
  dialogue: DialogueState | null;
  /** The door being read. */
  room: RoomId | null;
  /** The case instrument in use, such as a computer terminal. */
  panel: string | null;
  /** The case that has just been closed, while its ending plays. */
  closing: { id: RoomId; result: Result } | null;
  /** The last page of the story, after the victory. */
  epilogue: boolean;
  /** True while walking through a door, so nothing else can happen. */
  busy: boolean;
  prompt: Prompt | null;
  area: BiomeId | null;
  caption: string | null;
  nav: Nav | null;
  toasts: Toast[];
  flags: ReadonlySet<string>;
  areas: ReadonlySet<string>;
  achievements: ReadonlySet<string>;
  results: Results;
  cases: Record<string, unknown>;
  destination: BuildingId | null;
  /** Where the player stands on the island. Saved. */
  position: { x: number; y: number } | null;
  /** Where the player stands inside a building. Not saved: they come back in by the door. */
  spot: { x: number; y: number } | null;
  muted: boolean;
  sound: SoundLevels;
  /** True while the player is using a touch screen rather than a keyboard or mouse. */
  touch: boolean;
  /** Screen pixels per art pixel, so the interface matches the world. */
  scale: number;
  loadProgress: number;
}

const saved = loadSave();
const QUIET = { overlay: null, dialogue: null, room: null, panel: null, closing: null, epilogue: false, busy: false, spot: null, prompt: null, nav: null, area: null } as const;
let state: GameState = {
  mode: 'loading', place: 'island', ...QUIET, caption: null, toasts: [],
  flags: new Set(saved.flags), areas: new Set(saved.areas), achievements: new Set(saved.achievements), results: saved.results, cases: saved.cases,
  destination: saved.destination, position: saved.position, muted: saved.muted, sound: saved.sound, touch: false, scale: 3, loadProgress: 0,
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

// --- Saving ---------------------------------------------------------------

export function persist(): void {
  const { flags, areas, achievements, results, cases, destination, position, muted, sound } = state;
  writeSave({ version: 2, flags: [...flags], areas: [...areas], achievements: [...achievements], results, cases, destination, position, muted, sound });
}
export const hasSave = (): boolean => state.flags.has('arrived');
/** Wipe the investigation. Sound settings are the player's, not the investigation's, so they stay. */
export function resetProgress(): void {
  const blank = emptySave();
  setState({ ...QUIET, place: 'island', toasts: [], flags: new Set(), areas: new Set(), achievements: new Set(), results: {}, cases: {}, destination: null, position: blank.position });
  persist();
}
/** Close every window, for a change of scene. */
export const quieten = (): void => setState({ ...QUIET });

// --- Progress -------------------------------------------------------------

/** True when the player should be able to walk. */
export const worldHasFocus = (): boolean => state.mode === 'play' && !state.dialogue && !state.room && !state.overlay && !state.panel && !state.closing && !state.epilogue && !state.busy;

let toastId = 0;
export function toast(icon: string, title: string, text: string): void {
  const t = { id: ++toastId, icon, title, text };
  setState({ toasts: [...state.toasts, t] });
  setTimeout(() => setState({ toasts: state.toasts.filter((e) => e.id !== t.id) }), 5200);
}
function award(): void {
  const won = ACHIEVEMENTS.filter((a) => !state.achievements.has(a.id) && a.earned(state));
  if (!won.length) return;
  setState({ achievements: new Set([...state.achievements, ...won.map((a) => a.id)]) });
  for (const a of won) toast('ui/trophy-on.png', a.name, a.how);
  emit('sound', 'achievement');
}
export function raise(...names: string[]): void {
  const fresh = names.filter((n) => !state.flags.has(n));
  if (!fresh.length) return;
  setState({ flags: new Set([...state.flags, ...fresh]) });
  award();
  persist();
}
export function enterArea(area: BiomeId): void {
  if (area === state.area) return;
  setState({ area });
  if (state.areas.has(area)) return;
  setState({ areas: new Set([...state.areas, area]) });
  award();
  persist();
}
export function saveCase(id: RoomId, data: unknown): void {
  setState({ cases: { ...state.cases, [id]: data } });
  persist();
}
/** Record a solved case, keep the best result, and play its ending. */
export function closeCase(id: RoomId, result: Result): void {
  setState({ results: { ...state.results, [id]: better(state.results[id], result) }, panel: null, closing: { id, result }, destination: state.destination === id ? null : state.destination });
  raise(solvedFlag(id), ...(id === 'vault' ? [ENDING_DUE] : []));
  award();
  persist();
}
export function setDestination(destination: BuildingId | null): void {
  emit('sound', 'pin');
  setState({ destination });
  persist();
}

// --- Conversation ---------------------------------------------------------

/** Open the first conversation in a script that fits. Extra flags are raised once it has been read. */
export function converse(script: Script | undefined, extra: string[] = []): void {
  const dialogue = script ? begin(script, state.flags) : null;
  if (!dialogue) return;
  setState({ dialogue: { ...dialogue, pending: [...dialogue.pending, ...extra] }, prompt: null });
}
export const talkTo = (npc: string): void => converse(NPC_SCRIPTS[npc as keyof typeof NPC_SCRIPTS], [`met:${npc}`]);
export const inspect = (object: string): void => converse(OBJECT_SCRIPTS[object as keyof typeof OBJECT_SCRIPTS], [`seen:${object}`]);

function apply(step: Step): void {
  setState({ dialogue: step.state });
  raise(...step.raised);
}
export const advanceDialogue = (): void => { if (state.dialogue) apply(advance(state.dialogue)); };
export const chooseTopic = (i: number): void => { if (state.dialogue) { emit('sound', 'select'); apply(choose(state.dialogue, i)); } };
export const moveTopicCursor = (by: number): void => { if (state.dialogue?.choosing) { emit('sound', 'blip'); setState({ dialogue: moveCursor(state.dialogue, by) }); } };

export const areaLabel = (a: BiomeId): string => AREA_NAMES[a];
export function setMuted(muted: boolean): void { setState({ muted }); persist(); }
export function setSound(change: Partial<SoundLevels>): void { setState({ sound: { ...state.sound, ...change } }); persist(); }
