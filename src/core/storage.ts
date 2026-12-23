/** Versioned saving. Everything persisted between visits goes through here. */
export interface SaveData {
  version: 1;
  flags: string[];
  areas: string[];
  position: { x: number; y: number } | null;
  muted: boolean;
}
export const SAVE_KEY = 'cybermine.save';
export const emptySave = (): SaveData => ({ version: 1, flags: [], areas: [], position: null, muted: false });

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);

/** Accepts anything found in storage and returns a usable save, dropping what it cannot trust. */
export function parseSave(raw: string | null): SaveData {
  const save = emptySave();
  if (!raw) return save;
  try {
    const d = JSON.parse(raw) as Partial<SaveData> | null;
    if (!d || d.version !== 1) return save;
    save.flags = strings(d.flags);
    save.areas = strings(d.areas);
    save.muted = d.muted === true;
    const p = d.position;
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) save.position = { x: p.x, y: p.y };
  } catch { /* A damaged save starts a fresh investigation. */ }
  return save;
}
export function loadSave(): SaveData {
  try { return parseSave(localStorage.getItem(SAVE_KEY)); } catch { return emptySave(); }
}
export function writeSave(data: SaveData): void {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* Private browsing: play on without saving. */ }
}
