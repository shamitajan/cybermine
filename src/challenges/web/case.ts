/** Rules of Case 03. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import type { Outcome as Told } from '../types.ts';
import { PASSES, REQUESTS } from './records.ts';
import { BELL, BOOKINGS, MENDS, ask, knock, readNote, tryMends, type ThreadId } from './site.ts';

export const THREADS: { id: ThreadId; name: string; path: string; flaw: string }[] = [
  { id: 'desk', name: 'Booking desk', path: '/bookings', flaw: 'SQL injection' },
  { id: 'board', name: 'Notice board', path: '/notices', flaw: 'Cross-site scripting' },
  { id: 'door', name: 'Staff door', path: '/staff', flaw: 'Weak login' },
];
const IDS = THREADS.map((t) => t.id);
export const CLUES = ['book', 'spider'] as const;

export interface WebState {
  /** Things in the room the player has studied. */
  read: string[];
  /** Threads whose guilty request has been found, then repeated on the practice site, then mended. */
  traced: ThreadId[];
  proved: ThreadId[];
  mended: ThreadId[];
  wrong: string[];
  hints: string[];
  done: boolean;
}
export type Outcome = Told<WebState>;
export const blank = (): WebState => ({ read: [], traced: [], proved: [], mended: [], wrong: [], hints: [], done: false });

export const POINTS = { clue: 5, trace: 15, prove: 20, mend: 20, passes: 25 };
export const COST = { wrong: 5, hint: 5 };
export const MAX = CLUES.length * POINTS.clue + THREADS.length * (POINTS.trace + POINTS.prove + POINTS.mend) + POINTS.passes;

const strings = <T extends string>(v: unknown, ok: (s: string) => boolean): T[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is T => typeof s === 'string' && ok(s)))] : []);
/** Rebuild a state from a save, dropping anything that does not belong or could not have happened. */
export function restore(saved: unknown): WebState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof WebState, unknown>>;
  const traced = strings<ThreadId>(s.traced, (t) => IDS.includes(t as ThreadId)), proved = strings<ThreadId>(s.proved, (t) => traced.includes(t as ThreadId)), mended = strings<ThreadId>(s.mended, (t) => proved.includes(t as ThreadId));
  return {
    read: strings(s.read, (r) => (CLUES as readonly string[]).includes(r)), traced, proved, mended,
    wrong: strings(s.wrong, (w) => /^(trace|mend|pass):/.test(w)), hints: strings(s.hints, () => true),
    done: mended.length === IDS.length && s.done === true,
  };
}
const add = <T extends string>(list: T[], item: T): T[] => (list.includes(item) ? list : [...list, item]);
const good = (state: WebState, title: string, text: string, points = 0): Outcome => ({ state, ok: true, title, text, points });
const refuse = (state: WebState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });
const bad = (state: WebState, key: string, title: string, text: string): Outcome => ({ state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: state.wrong.includes(key) ? 0 : -COST.wrong });

export const study = (s: WebState, what: string): WebState => ({ ...s, read: add(s.read, what) });
export const allMended = (s: WebState): boolean => s.mended.length === IDS.length;

/** Say that a request is one of the three that did the damage. */
export function trace(s: WebState, id: string): Outcome {
  const r = REQUESTS.find((q) => q.id === id)!;
  if (!r.cut) return bad(s, `trace:${id}`, 'An honest request', r.why);
  if (s.traced.includes(r.cut)) return refuse(s, 'Already marked', r.why);
  return good({ ...s, traced: add(s.traced, r.cut) }, 'That cut a thread', r.why, POINTS.trace);
}

const FIRST = 'Find the request that did it on the thread reel first. Then try the same thing here.';
function prove(s: WebState, t: ThreadId, title: string, text: string): Outcome {
  return s.proved.includes(t) ? good(s, title, text) : good({ ...s, proved: add(s.proved, t) }, title, text, POINTS.prove);
}
/** The three experiments. This is a practice copy, so trying things costs nothing. */
export function book(s: WebState, name: string): Outcome {
  if (!s.traced.includes('desk')) return refuse(s, 'Not yet', FIRST);
  const { rows, error } = ask(name);
  if (error) return refuse(s, 'The desk trips', `${error} It read part of your name as part of its own question.`);
  if (rows.length === BOOKINGS.length) return prove(s, 'desk', 'Every booking, to anyone', 'You typed a name and the desk took an order. That is SQL injection. Now you know how it was cut, you can mend it at the loom.');
  if (rows.length === 1) return good(s, `${rows[0]!.name}\u2019s booking`, 'One name, one booking. The desk behaved. Can you make it answer a question it was never meant to ask?');
  return refuse(s, 'No booking found', 'The desk understood you, but nobody matched. What could you add that is true for everybody?');
}
export function pin(s: WebState, note: string): Outcome {
  if (!s.traced.includes('board')) return refuse(s, 'Not yet', FIRST);
  const { does, pieces } = readNote(note);
  if (does.includes(BELL)) return prove(s, 'board', 'The bell rings', 'You wrote a note and the spider did as it said. That is XSS. You asked for a bell. CAVE-IN asked for the pass of everyone who read it.');
  if (does.length) return refuse(s, 'She twitches', 'The spider tried to follow your note, but it isn\u2019t an order she knows. She does know how to ring a bell.');
  if (pieces.some((p) => p.as === 'order')) return refuse(s, 'She read only part of it', 'Some of your note was taken as an instruction, not as words. She does what lies between an opening mark and its closing mark.');
  return refuse(s, 'Read aloud', 'The spider reads your note to an empty room. They were only words. What would she do instead of say?');
}
export function login(s: WebState, name: string, password: string): Outcome {
  if (!s.traced.includes('door')) return refuse(s, 'Not yet', FIRST);
  const heard = knock(name, password);
  if (heard === 'in') return prove(s, 'door', 'Welcome, Silka', 'A common word, a helpful door, and nobody counting. CAVE-IN\u2019s program needed 312 tries and forty seconds.');
  if (heard === 'wrong') return refuse(s, 'Right name, wrong password', 'The door just told a stranger that this name is real. It didn\u2019t slow down, either. Try again.');
  return refuse(s, 'No keeper of that name', 'So that name isn\u2019t worth guessing at. Kind of the door to say so.');
}

/** Put mends on a thread and send everyone through again. */
export function mend(s: WebState, t: ThreadId, chosen: string[]): Outcome {
  if (!s.proved.includes(t)) return refuse(s, 'Not yet', 'You can\u2019t mend what you don\u2019t understand. Make it happen on the practice site first.');
  if (s.mended.includes(t)) return refuse(s, 'Already whole', 'This thread is mended.');
  const picked = MENDS[t].filter((m) => chosen.includes(m.id)), slip = picked.find((m) => !m.right);
  if (!picked.length) return refuse(s, 'Nothing to test', 'Choose a mend first.');
  if (slip) return bad(s, `mend:${t}:${slip.id}`, 'It doesn\u2019t hold', slip.why);
  const failed = tryMends(t, chosen).filter((r) => !r.ok).length;
  if (failed) return refuse(s, 'Good, but not enough', `Nothing you chose is wrong, but ${failed === 1 ? 'one intruder still gets' : `${failed} intruders still get`} what they came for. This thread needs more than one mend.`);
  return good({ ...s, mended: add(s.mended, t) }, 'The thread holds', t === 'door' ? 'Slow answers, no gossip, and a second proof. No one of them is enough. Together they are a lock.' : picked[0]!.why, POINTS.mend);
}

export function endPasses(s: WebState, chosen: string[]): Outcome {
  if (!allMended(s)) return refuse(s, 'Not yet', 'If you end a pass while the threads are cut, they will only come back in. Mend all three first.');
  const slip = PASSES.find((p) => !p.bad && chosen.includes(p.id));
  if (slip) return bad(s, `pass:${slip.id}`, 'That one is honest', slip.why);
  const left = PASSES.filter((p) => p.bad && !chosen.includes(p.id)).length;
  if (left === 2) return refuse(s, 'Nothing chosen', 'Choose the passes that CAVE-IN is holding.');
  if (left) return refuse(s, 'Someone is still inside', 'You are right about that one, but it isn\u2019t the only one. A stolen pass still has its owner\u2019s name on it. Compare where each was opened with where it was last used.');
  return good({ ...s, done: true }, 'Signed out', 'Both passes go dark.', POINTS.passes);
}

export function result(s: WebState): Result {
  const earned = s.read.length * POINTS.clue + s.traced.length * POINTS.trace + s.proved.length * POINTS.prove + s.mended.length * POINTS.mend + (s.done ? POINTS.passes : 0);
  return { score: Math.max(0, earned - s.wrong.length * COST.wrong - s.hints.length * COST.hint), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}

const HINTS: Record<ThreadId, [string, string, string]> = {
  desk: ['The desk gives one booking for one name. Look for the time it gave far too much.', 'I put a mark before the name and another after it. Close the first one yourself, then keep talking. Say something that is always so. And remember, my last mark is still waiting at the end.', 'Don\u2019t teach the desk to be afraid of punctuation. I have guests with punctuation. Teach it which part is the question and which part is the guest.'],
  board: ['Read the notes aloud. One of them stops being words halfway through.', 'She does whatever sits between an opening mark and its closing mark. Ask her for something harmless. She likes the bell.', 'You can\u2019t list every bad word there is. Think about the moment she reads a note. What if she simply read out the marks?'],
  door: ['Anyone can get a password wrong. Look at how many times, and how quickly.', 'The door tells you when the name is right. After that, think like somebody in a hurry who runs a pavilion. I\u2019m not proud of it.', 'One stitch won\u2019t hold this one. Slow them down, tell them nothing, and ask for something they can\u2019t guess. And please don\u2019t lock me out.'],
};
/** A nudge towards where to look. `on` is the thread being worked on, if any. */
export function hintFor(s: WebState, on: ThreadId | null): { key: string; text: string } {
  if (allMended(s)) return { key: 'passes', text: 'The threads are whole, but whoever was already inside is still inside. A pass should be used where it was opened.' };
  const t = on && !s.mended.includes(on) ? on : IDS.find((i) => !s.mended.includes(i))!, step = !s.traced.includes(t) ? 0 : !s.proved.includes(t) ? 1 : 2;
  return { key: `${t}:${step}`, text: HINTS[t][step] };
}
export function takeHint(s: WebState, on: ThreadId | null): Outcome {
  const h = hintFor(s, on);
  return good({ ...s, hints: add(s.hints, h.key) }, 'Silka', h.text, s.hints.includes(h.key) ? 0 : -COST.hint);
}
