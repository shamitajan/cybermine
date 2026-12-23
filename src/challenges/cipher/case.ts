/** Rules of Case 02. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import type { Outcome as Told } from '../types.ts';
import { PER_LETTER, PER_SIGN, caesar, decode, encode, lamps, letters } from './codes.ts';

export const SHIFTS = { first: 3, last: 7 };
export const PLAIN = ['THE WATCHER SLEEPS BENEATH THE STARS', 'LOOK BEHIND THE CLOCK', 'THE KEY IS EMBER LANTERN'] as const;
export const ACCESS_KEY = 'EMBER LANTERN';
/** What is written on each scrap of paper. */
export const MESSAGES = [caesar(PLAIN[0], SHIFTS.first), encode(PLAIN[1]), encode(caesar(PLAIN[2], SHIFTS.last))] as const;
/** Where each message turns up. */
export const FOUND = ['tape', 'slip', 'card'] as const;
export const CLUES = ['bust', 'book', 'chart', 'clock'] as const;

export interface CipherState {
  /** Clues studied and messages found. */
  read: string[];
  /** How many messages have been read, 0 to 3. */
  solved: number;
  /** The last message has had its outer wrapping taken off. */
  unwrapped: boolean;
  wrong: string[];
  hints: string[];
  done: boolean;
}
export type Outcome = Told<CipherState>;
export const blank = (): CipherState => ({ read: [], solved: 0, unwrapped: false, wrong: [], hints: [], done: false });

export const POINTS = { clue: 5, message: [40, 50, 40], unwrap: 30, lock: 20 };
export const COST = { wrong: 5, hint: 5 };
export const MAX = CLUES.length * POINTS.clue + POINTS.message.reduce((a, b) => a + b) + POINTS.unwrap + POINTS.lock;

const strings = (v: unknown, ok: (s: string) => boolean): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
/** Rebuild a state from a save, dropping anything that does not belong. */
export function restore(saved: unknown): CipherState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof CipherState, unknown>>;
  const solved = [1, 2, 3].includes(s.solved as number) ? (s.solved as number) : 0;
  return {
    read: strings(s.read, (r) => [...FOUND, ...CLUES].includes(r as 'tape')),
    solved, unwrapped: solved === 3 || (solved === 2 && s.unwrapped === true),
    wrong: strings(s.wrong, (w) => /^(wheel|lamps|lock):/.test(w)), hints: strings(s.hints, () => true),
    done: solved === 3 && s.done === true,
  };
}
const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
const good = (state: CipherState, title: string, text: string, points: number): Outcome => ({ state, ok: true, title, text, points });
const refuse = (state: CipherState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });
const bad = (state: CipherState, key: string, title: string, text: string): Outcome => ({ state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: state.wrong.includes(key) ? 0 : -COST.wrong });

export const read = (s: CipherState, ...what: string[]): CipherState => ({ ...s, read: what.reduce(add, s.read) });
/** The message on the bench: the first unread one that has been found. */
export const current = (s: CipherState): number | null => (s.solved < 3 && s.read.includes(FOUND[s.solved]!) ? s.solved : null);
/** The text as it stands now, including a last message with its outer layer removed. */
export const textOf = (s: CipherState, i: number): string => (i === 2 && s.unwrapped ? decode(MESSAGES[2]) : MESSAGES[i]!);

const LESSON = [
  'Every letter was moved along by three. There are only 25 settings to try, so a cipher like this keeps a secret from nobody.',
  'There was no key to find. Anyone who knows the alphabet can read this, so it is encoding, not encryption.',
  'Two old wrappings, one inside the other, and neither was strong. Hiding a secret isn\u2019t the same as protecting it.',
];
function solve(s: CipherState, i: number): Outcome {
  return good({ ...s, solved: i + 1 }, `\u201c${PLAIN[i]}\u201d`, LESSON[i]!, POINTS.message[i]!);
}
/** Read the message through the letter wheel, moving every letter back. */
export function turn(s: CipherState, back: number): Outcome {
  const i = current(s);
  if (i === null) return refuse(s, 'Nothing to read', 'Find the next message first.');
  if (i === 1 || (i === 2 && !s.unwrapped)) return bad(s, `wheel:${i}`, 'The wheel can\u2019t read this', 'The wheel has 26 capital letters. This has small letters and numbers too, so it is written in a different alphabet.');
  if (back === (i === 0 ? SHIFTS.first : SHIFTS.last)) return solve(s, i);
  return bad(s, `wheel:${i}:${back}`, `Moved back ${back}`, `It reads \u201c${caesar(textOf(s, i), -back).split(' ').slice(0, 3).join(' ')}\u2026\u201d Those aren\u2019t words. Is there something in this room that says how far?`);
}
/** Read the message through the lamp machine. */
export function light(s: CipherState, perSign: number, perLetter: number): Outcome {
  const i = current(s);
  if (i === null) return refuse(s, 'Nothing to read', 'Find the next message first.');
  if (i === 0 || s.unwrapped) return bad(s, `lamps:${i}`, 'The lamps make no sense of it', 'It is all capitals, with spaces between the words. That looks like ordinary writing with its letters moved.');
  if (perSign === PER_SIGN && perLetter === PER_LETTER) {
    return i === 1 ? solve(s, 1) : good({ ...s, unwrapped: true }, 'One layer off', 'Real letters, and spaces between words, but still not words. There is a second wrapping underneath.', POINTS.unwrap);
  }
  return bad(s, `lamps:${i}:${perSign}:${perLetter}`, `Cut ${perSign} and ${perLetter}`, `It prints \u201c${letters(lamps(MESSAGES[i]!, perSign), perLetter).slice(0, 10)}\u2026\u201d The lamps are being cut in the wrong places.`);
}
export function unlock(s: CipherState, words: string): Outcome {
  const said = words.toUpperCase().replace(/[^A-Z]/g, '');
  if (s.solved < 3) return refuse(s, 'It won\u2019t turn', 'You haven\u2019t read the last message yet.');
  if (!said) return refuse(s, 'Two words', 'Set the letters first.');
  if (said === ACCESS_KEY.replace(' ', '')) return good({ ...s, done: true }, 'Click', 'The lock opens.', POINTS.lock);
  if (said === PLAIN[2].replace(/ /g, '')) return refuse(s, 'Too many letters', 'The lock has room for two words. Which two are the key?');
  return bad(s, `lock:${said}`, 'It won\u2019t turn', 'Those aren\u2019t the words. The last message says exactly what the key is.');
}

export function result(s: CipherState): Result {
  const earned = CLUES.filter((c) => s.read.includes(c)).length * POINTS.clue + POINTS.message.slice(0, s.solved).reduce((a, b) => a + b, 0) + (s.unwrapped ? POINTS.unwrap : 0) + (s.done ? POINTS.lock : 0);
  return { score: Math.max(0, earned - s.wrong.length * COST.wrong - s.hints.length * COST.hint), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}

/** A nudge towards where to look, never the setting itself. */
export function hintFor(s: CipherState): { key: string; text: string } {
  const i = current(s);
  if (s.solved === 3) return { key: 'lock', text: 'The chest wants the name of the key, and nothing else from the sentence.' };
  if (i === null) return [
    { key: 'find:0', text: 'The great wheel has been printing all night. Start with what it printed.' },
    { key: 'find:1', text: 'The watcher isn\u2019t a person. Ask yourself where one finds stars indoors, and what might be beneath them.' },
    { key: 'find:2', text: 'For once CAVE-IN has said exactly what it means. Do as the message says.' },
  ][s.solved]!;
  if (i === 0) return s.read.includes('bust') ? { key: 'shift:0', text: 'Look at the old general\u2019s crown again. What is there to count?' } : { key: 'bust', text: 'Moving letters along was a general\u2019s trick. We keep his bust by the bookcase. Go and look him in the eye.' };
  if (i === 1) return s.read.includes('book') ? { key: 'cut:1', text: 'Two numbers matter. How many lamps does it take to tell sixty-four signs apart? And how many for an ordinary letter? The book gives both.' } : { key: 'book', text: 'Small letters, capitals and numbers. That is no moved alphabet. I have a book about signs like these.' };
  if (!s.unwrapped) return { key: 'layer', text: 'It is wrapped twice. You can only see the outer paper. Which earlier message does it look like?' };
  return { key: 'shift:2', text: 'The card says the tower keeps the hour. A stopped clock is very good at keeping an hour.' };
}
export function takeHint(s: CipherState): Outcome {
  const h = hintFor(s);
  return good({ ...s, hints: add(s.hints, h.key) }, 'Quill', h.text, s.hints.includes(h.key) ? 0 : -COST.hint);
}
