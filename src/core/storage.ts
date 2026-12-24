/** Versioned saving. Everything persisted between visits goes through here. */
import { BUILDINGS, type BuildingId } from '../content/world.ts';
import type { Result, Results } from './score.ts';

/** Volumes, from 0 to 10. */
export interface SoundLevels { master: number; music: number; effects: number }
export const LOUDEST = 10;
/** Music sits under the effects, and there is room to turn everything up. */
export const DEFAULT_SOUND: SoundLevels = { master: 8, music: 6, effects: 8 };

export interface SaveData {
  version: 2;
  flags: string[];
  areas: string[];
  position: { x: number; y: number } | null;
  muted: boolean;
  sound: SoundLevels;
  /** Where the player asked to be guided. */
  destination: BuildingId | null;
  achievements: string[];
  /** Best result for each solved case. */
  results: Results;
  /** Work in progress inside each case. Every case checks its own entry when it loads it. */
  cases: Record<string, unknown>;
}
export const SAVE_KEY = 'cybermine.save';
export const emptySave = (): SaveData => ({ version: 2, flags: [], areas: [], position: null, muted: false, sound: DEFAULT_SOUND, destination: null, achievements: [], results: {}, cases: {} });

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Accepts anything found in storage and returns a usable save, dropping what it cannot trust. */
export function parseSave(raw: string | null): SaveData {
  const save = emptySave();
  if (!raw) return save;
  try {
    const d = record(JSON.parse(raw));
    // Version 1 (Stage 1) has the same fields, only fewer, so it is read the same way.
    if (d.version !== 1 && d.version !== 2) return save;
    save.flags = strings(d.flags);
    save.areas = strings(d.areas);
    save.muted = d.muted === true;
    const levels = record(d.sound);
    save.sound = { ...DEFAULT_SOUND };
    for (const k of ['master', 'music', 'effects'] as const) if (Number.isFinite(levels[k])) save.sound[k] = Math.min(LOUDEST, Math.max(0, Math.round(levels[k] as number)));
    const p = record(d.position);
    if (Number.isFinite(p.x) && Number.isFinite(p.y)) save.position = { x: p.x as number, y: p.y as number };
    save.destination = BUILDINGS.find((b) => b.id === d.destination)?.id ?? null;
    save.achievements = strings(d.achievements);
    save.cases = record(d.cases);
    for (const b of BUILDINGS) {
      const r = record(record(d.results)[b.id]);
      if (b.id !== 'hq' && ['score', 'max', 'hints', 'mistakes'].every((k) => Number.isFinite(r[k]))) save.results[b.id] = r as unknown as Result;
    }
  } catch { /* A damaged save starts a fresh investigation. */ }
  return save;
}
export function loadSave(): SaveData {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return emptySave(); }
}
export function writeSave(data: SaveData): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* Private browsing: play on without saving. */ }
}
