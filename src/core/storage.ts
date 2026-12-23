/** Versioned saving. Everything persisted between visits goes through here. */
import { BUILDINGS, type BuildingId } from '../content/world.ts';
import type { Result, Results } from './score.ts';

export interface SaveData {
  version: 2;
  flags: string[];
  areas: string[];
  position: { x: number; y: number } | null;
  muted: boolean;
  /** Where the player asked to be guided. */
  destination: BuildingId | null;
  achievements: string[];
  /** Best result for each solved case. */
  results: Results;
  /** Work in progress inside each case. Every case checks its own entry when it loads it. */
  cases: Record<string, unknown>;
}
export const SAVE_KEY = 'cybermine.save';
export const emptySave = (): SaveData => ({ version: 2, flags: [], areas: [], position: null, muted: false, destination: null, achievements: [], results: {}, cases: {} });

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
