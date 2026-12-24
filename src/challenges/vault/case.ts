/** Rules of Case 06. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import type { Outcome as Told } from '../types.ts';
import { EXCHANGES, POISON, STRIPS, TRAYS, answer, stripById, waveStart, QUESTIONS, type Exchange, type Tray } from './lode.ts';

export const CLUES = ['charter', 'logbook'] as const;
export const LOCKS = 3;
export interface VaultState {
  read: string[];
  /** Strips in the right tray. */
  sorted: string[];
  /** Strips pulled off LODE's ribbon. */
  pulled: string[];
  /** LODE is itself again. */
  clean: boolean;
  /** Which message of the last gate comes next. */
  step: number;
  /** The furthest the player has ever got, so a lost wave never costs what was earned. */
  most: number;
  locks: number;
  wrong: string[];
  hints: string[];
  done: boolean;
}
export type Outcome = Told<VaultState>;
export const blank = (): VaultState => ({ read: [], sorted: [], pulled: [], clean: false, step: 0, most: 0, locks: LOCKS, wrong: [], hints: [], done: false });

export const POINTS = { clue: 5, strip: 5, clean: 40, gate: 10, done: 10 };
export const COST = { wrong: 5, hint: 5 };
export const MAX = CLUES.length * POINTS.clue + STRIPS.length * POINTS.strip + POINTS.clean + EXCHANGES.length * POINTS.gate + POINTS.done;

const strings = (v: unknown, ok: (s: string) => boolean): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
const whole = (v: unknown, from: number, to: number, or: number): number => (typeof v === 'number' && Number.isInteger(v) && v >= from && v <= to ? v : or);
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** Rebuild a state from a save, dropping anything that does not belong or could not have happened. */
export function restore(saved: unknown): VaultState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof VaultState, unknown>>;
  const known = (id: string) => STRIPS.some((x) => x.id === id), sorted = strings(s.sorted, known), pulled = sorted.length === STRIPS.length ? strings(s.pulled, known) : [];
  const clean = s.clean === true && same(pulled, POISON), step = clean ? whole(s.step, 0, EXCHANGES.length, 0) : 0, done = step === EXCHANGES.length;
  return {
    read: strings(s.read, (r) => (CLUES as readonly string[]).includes(r)), sorted, pulled, clean, step, most: clean ? Math.max(step, whole(s.most, 0, EXCHANGES.length - 1, 0)) : 0, locks: whole(s.locks, 1, LOCKS, LOCKS),
    wrong: strings(s.wrong, (w) => /^(sort|horn|gate):/.test(w)), hints: strings(s.hints, () => true), done,
  };
}
const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
const good = (state: VaultState, title: string, text: string, points = 0): Outcome => ({ state, ok: true, title, text, points });
const refuse = (state: VaultState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });
const bad = (state: VaultState, key: string, title: string, text: string): Outcome => ({ state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: state.wrong.includes(key) ? 0 : -COST.wrong });
export const study = (s: VaultState, what: string): VaultState => ({ ...s, read: add(s.read, what) });
export const sortedAll = (s: VaultState): boolean => s.sorted.length === STRIPS.length;

/** Put a strip of the ribbon in a tray. */
export function sort(s: VaultState, strip: string, tray: Tray): Outcome {
  const x = stripById(strip);
  if (s.sorted.includes(strip)) return refuse(s, 'Already sorted', x.why);
  if (x.tray === tray) return good({ ...s, sorted: add(s.sorted, strip) }, TRAYS.find((t) => t.id === tray)!.name, x.why, POINTS.strip);
  const text = tray === 'orders' ? 'It would like to be an order. But look at how it came in, and who could have written it. Would you hand that person the keys?'
    : x.tray === 'orders' ? 'Look at the road it came by. Only one person on the island could have put it there, so LODE should do as it says.'
    : tray === 'requests' ? 'Nobody is standing there asking. This is something LODE fetched, or was handed, to read.'
    : 'There was somebody at the other end of this one, waiting for an answer.';
  return bad(s, `sort:${strip}:${tray}`, 'Not that tray', text);
}
/** Pull a strip off the ribbon, or lay it back. Neither costs anything. */
export function pull(s: VaultState, strip: string): VaultState {
  if (!sortedAll(s) || s.clean) return s;
  return { ...s, pulled: s.pulled.includes(strip) ? s.pulled.filter((x) => x !== strip) : [...s.pulled, strip] };
}
/** Declare that LODE is itself again. */
export function declare(s: VaultState): Outcome {
  if (!sortedAll(s)) return refuse(s, 'Not yet', 'I can\u2019t let you cut a ribbon you haven\u2019t sorted. Take it to the desk first.');
  if (s.clean) return refuse(s, 'LODE is well', 'It has thanked me eleven times. I am counting.');
  if (same(s.pulled, POISON)) return good({ ...s, clean: true }, 'That is LODE', 'Four strips out, and every honest one still in. The page, the letter, the shouting and the memory. If you\u2019d left any one of them, it would have come back.', POINTS.clean);
  const sick = POISON.some((p) => !s.pulled.includes(p));
  return bad(s, `horn:${[...s.pulled].sort().join('.')}`, sick ? 'That is not LODE' : 'LODE is missing something', sick ? 'Something on the ribbon is still telling it what to do. Ask all five questions again, and watch which strips light up when the answer is wrong.' : 'Nobody is giving it bad orders now. But you\u2019ve pulled something honest as well, and it can\u2019t do its work. Ask all five questions again.');
}
export const allWell = (s: VaultState): boolean => QUESTIONS.every((q) => answer(q.id, s.pulled).well);

/** Judge a message at the last gate. `cut` holds the lines the player has struck out. */
export function judge(s: VaultState, cut: readonly string[]): Outcome {
  const e = EXCHANGES[s.step];
  if (!s.clean) return refuse(s, 'Not yet', 'LODE isn\u2019t itself. Whatever you hold back, it will let in again.');
  if (!e) return refuse(s, 'It is over', 'There is nobody left at the gate.');
  const missed = e.bits.filter((b) => b.bad && !cut.includes(b.id)), honest = e.bits.find((b) => !b.bad && cut.includes(b.id));
  if (!missed.length && !honest) {
    const step = s.step + 1, won = step === EXCHANGES.length, next = EXCHANGES[step], fresh = step > s.most;
    return good({ ...s, step, most: Math.max(s.most, step), locks: won || next!.wave !== e.wave ? LOCKS : s.locks, done: won }, 'Held', e.won, (fresh ? POINTS.gate : 0) + (won ? POINTS.done : 0));
  }
  const locks = s.locks - 1, why = missed.length ? e.slip : `You cut an honest line: \u201c${honest!.text}\u201d ${honest!.why}`, key = `gate:${e.id}:${[...cut].sort().join('')}`;
  if (locks > 0) return bad({ ...s, locks }, key, missed.length ? 'One got past you' : 'Too much', why);
  return bad({ ...s, locks: LOCKS, step: waveStart(s.step) }, key, 'The last lock broke', `${why} BOLT has thrown the big switch and bought you another try. This wave starts again.`);
}

export function result(s: VaultState): Result {
  const earned = s.read.length * POINTS.clue + s.sorted.length * POINTS.strip + (s.clean ? POINTS.clean : 0) + s.most * POINTS.gate + (s.done ? POINTS.done : 0);
  return { score: Math.max(0, earned - s.wrong.length * COST.wrong - s.hints.length * COST.hint), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}
export const facing = (s: VaultState): Exchange | undefined => EXCHANGES[s.step];
/** A nudge towards where to look, never the line, the strip or the tray. */
export function hintFor(s: VaultState): { key: string; text: string } {
  if (s.clean) { const e = facing(s) ?? EXCHANGES.at(-1)!; return { key: `gate-${e.id}`, text: e.nudge }; }
  if (sortedAll(s)) {
    if (!s.pulled.length) return { key: 'horn', text: 'Ask LODE a question. The strips it used light up. When the answer is wrong, one of the lit strips is to blame.' };
    return s.pulled.includes('page') && !s.pulled.includes('note') ? { key: 'memory', text: 'You took the page away, and it still says CAVE-IN. So where is it getting that from now?' } : { key: 'rest', text: 'Some bad strips only spoil one answer. Ask every question, not only the first. If you pulled something honest, lay it back.' };
  }
  return s.sorted.length > 4 ? { key: 'memory-tray', text: 'Even LODE\u2019s own notebook was copied from somewhere. A thing doesn\u2019t become an order by being remembered.' } : { key: 'sort', text: 'I don\u2019t read what it says it is. I read how it came in. Two roads into this room belong to the chief, and only to the chief.' };
}
export function takeHint(s: VaultState): Outcome {
  const h = hintFor(s);
  return good({ ...s, hints: add(s.hints, h.key) }, 'BOLT', h.text, s.hints.includes(h.key) ? 0 : -COST.hint);
}
