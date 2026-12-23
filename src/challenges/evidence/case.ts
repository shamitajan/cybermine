/** Rules of Case 05. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import type { Outcome as Told } from '../types.ts';
import { CARDS, DEEDS, HONEST, STORY, TAPES, TOWER, cardById, programById, tapeById } from './night.ts';

export const CLUES = ['notebook', 'page'] as const;
export interface EvidenceState {
  read: string[];
  /** Records whose clocks have been put right. */
  clocks: string[];
  /** Deeds tied to the program that did them. */
  tied: string[];
  /** Cards pinned to the board, in order. */
  board: string[];
  /** How many of them, from the left, are proven. */
  held: number;
  wrong: string[];
  hints: string[];
  done: boolean;
}
export type Outcome = Told<EvidenceState>;
export const blank = (): EvidenceState => ({ read: [], clocks: [], tied: [], board: [], held: 0, wrong: [], hints: [], done: false });

export const POINTS = { clue: 5, clock: 20, tie: 10, story: 60, done: 20 };
export const COST = { wrong: 5, hint: 5 };
export const MAX = CLUES.length * POINTS.clue + TAPES.length * POINTS.clock + DEEDS.length * POINTS.tie + POINTS.story + POINTS.done;

const strings = (v: unknown, ok: (s: string) => boolean): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
const proven = (board: string[]): number => { const i = STORY.findIndex((id, n) => board[n] !== id); return i < 0 ? STORY.length : i; };
/** Rebuild a state from a save, dropping anything that does not belong or could not have happened. */
export function restore(saved: unknown): EvidenceState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof EvidenceState, unknown>>;
  const clocks = strings(s.clocks, (c) => TAPES.some((t) => t.id === c)), tied = clocks.includes('urn') ? strings(s.tied, (d) => DEEDS.some((x) => x.id === d)) : [];
  const open = clocks.length === TAPES.length && tied.length === DEEDS.length, board = open ? strings(s.board, (c) => CARDS.some((x) => x.id === c)).slice(0, STORY.length) : [];
  const held = typeof s.held === 'number' && s.held > 0 ? Math.min(Math.floor(s.held), proven(board)) : 0;
  return { read: strings(s.read, (r) => (CLUES as readonly string[]).includes(r)), clocks, tied, board, held, wrong: strings(s.wrong, (w) => /^(clock|tie|board|origin):/.test(w)), hints: strings(s.hints, () => true), done: held === STORY.length && s.done === true };
}
const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
const good = (state: EvidenceState, title: string, text: string, points = 0): Outcome => ({ state, ok: true, title, text, points });
const refuse = (state: EvidenceState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });
const bad = (state: EvidenceState, key: string, title: string, text: string): Outcome => ({ state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: state.wrong.includes(key) ? 0 : -COST.wrong });
export const study = (s: EvidenceState, what: string): EvidenceState => ({ ...s, read: add(s.read, what) });
export const set = (s: EvidenceState): boolean => s.clocks.length === TAPES.length;
export const matched = (s: EvidenceState): boolean => s.tied.length === DEEDS.length;
export const told = (s: EvidenceState): boolean => s.held === STORY.length;

/** Say that an entry on a tape and a mark on the tower's roll are the same moment. */
export function align(s: EvidenceState, tape: string, entry: string, mark: string): Outcome {
  const t = tapeById(tape), e = t.entries.find((x) => x.id === entry)!, m = TOWER.find((x) => x.id === mark)!;
  if (s.clocks.includes(tape)) return refuse(s, 'Already set', 'This clock tells the truth now.');
  if (m.at - e.at === t.shift) return good({ ...s, clocks: add(s.clocks, tape) }, 'It fits', t.lesson, POINTS.clock);
  return bad(s, `clock:${tape}:${entry}:${mark}`, 'Not the same moment', `${e.why} ${m.why}`);
}
/** Say which program did a deed. */
export function tie(s: EvidenceState, deed: string, pid: number): Outcome {
  const d = DEEDS.find((x) => x.id === deed)!, p = programById(pid);
  if (!s.clocks.includes('urn')) return refuse(s, 'Not yet', 'The urn only counts minutes since it woke. Until you know when that was, you can\u2019t match a program to a time. Set its clock at the bench.');
  if (s.tied.includes(deed)) return refuse(s, 'Already tied', `That was ${d.pid}, ${programById(d.pid).name}.`);
  if (d.pid === pid) return good({ ...s, tied: add(s.tied, deed) }, 'That\u2019s the one', d.why, POINTS.tie);
  const real = programById(d.pid);
  const why = p.at > real.at ? 'It started too late to have done that. Nothing acts before it begins.'
    : p.at === real.at && p.name === real.name ? 'The right name and the right minute, but the wrong family. Look at who started it, and what it is holding.'
    : p.at === real.at ? 'The right minute, but look at what it is holding, and who started it.'
    : p.bad && real.bad ? 'You are in the right family. But this one started earlier, and its hands are full of something else.'
    : 'It was running at the time, but what is it holding? A program can only use what it has in its hands.';
  return bad(s, `tie:${deed}:${pid}`, 'Not that one', why);
}
/** Pin a card in the first free place, or take it down again. Neither costs anything. */
export function pin(s: EvidenceState, card: string): EvidenceState {
  const i = s.board.indexOf(card);
  if (i >= 0) return i < s.held ? s : { ...s, board: s.board.filter((c) => c !== card) };
  return s.board.length < STORY.length ? { ...s, board: [...s.board, card] } : s;
}
/** Swap a card with its neighbour on the right. */
export function swap(s: EvidenceState, i: number): EvidenceState {
  if (i < s.held || i + 1 >= s.board.length) return s;
  const board = [...s.board]; [board[i], board[i + 1]] = [board[i + 1]!, board[i]!];
  return { ...s, board };
}
/** Read the whole story aloud and see where it stops making sense. */
export function tell(s: EvidenceState): Outcome {
  if (!set(s) || !matched(s)) return refuse(s, 'Not yet', 'You would be guessing. Set all three clocks and match every deed first.');
  if (told(s)) return refuse(s, 'Already told', 'The story holds from end to end. Now find the card where they got in.');
  if (s.board.length < STORY.length) return refuse(s, 'There are gaps', `A story needs all ${STORY.length} places filled.`);
  const held = proven(s.board);
  if (held === STORY.length) return good({ ...s, held }, 'It holds', 'Every card needs the one before it. No gaps, no coincidences. That is what happened to us.', POINTS.story);
  const c = cardById(s.board[held]!), so = held ? `The first ${held === 1 ? 'card holds' : `${held} cards hold`}. Then it breaks.` : 'It breaks at the very first card.';
  return bad({ ...s, held: Math.max(held, s.held) }, `board:${s.board.join('.')}`, 'It doesn\u2019t hold', `${so} ${c.place === null ? c.why : `\u201c${c.text}\u201d comes later than that. ${HONEST.includes(c.source) ? 'Its own clock was right all along, so look at the clocks of the cards around it.' : `Its stamp comes from the ${c.source.toLowerCase()}. What did you learn about that clock?`}`}`);
}
/** Name the card where the attacker first got in. */
export function origin(s: EvidenceState, card: string): Outcome {
  if (!told(s)) return refuse(s, 'Not yet', 'Put the story in order first.');
  if (s.done) return refuse(s, 'Already found', 'It began with a letter.');
  const c = cardById(card);
  return card === 'letter' ? good({ ...s, done: true }, 'That\u2019s where it began', c.why, POINTS.done) : bad(s, `origin:${card}`, 'Not the way in', c.why);
}

export function result(s: EvidenceState): Result {
  const earned = s.read.length * POINTS.clue + s.clocks.length * POINTS.clock + s.tied.length * POINTS.tie + (told(s) ? POINTS.story : 0) + (s.done ? POINTS.done : 0);
  return { score: Math.max(0, earned - s.wrong.length * COST.wrong - s.hints.length * COST.hint), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}
/** A nudge towards where to look, never the entry, the number or the card. */
export function hintFor(s: EvidenceState): { key: string; text: string } {
  if (told(s)) return { key: 'origin', text: 'The first thing that happened and the first thing that worked aren\u2019t always the same. For each card, ask: could the next one have happened without it?' };
  if (set(s) && matched(s)) return { key: s.held > 2 ? 'late' : 'story', text: s.held > 2 ? 'Three of those cards don\u2019t belong at all. True isn\u2019t the same as important, and a label can say anything it likes.' : 'Don\u2019t sort the stamps as they\u2019re written. Correct each one for its clock first. I write the true time in pencil. It helps.' };
  if (s.clocks.includes('urn') && !matched(s)) return s.tied.length > 2 ? { key: 'family', text: 'Names are only labels. When two look alike, follow the branch down and see who started each one.' } : { key: 'tied', text: 'Turn the true time back into the urn\u2019s own count, then see what had started by then. And look at what each one is holding.' };
  return s.read.includes('notebook') ? { key: 'clock', text: 'Look for something the whole island would have felt at once. A door, a computer and an urn would each describe it in their own words.' } : { key: 'notebook', text: 'My notebook is on the stand. Page one is how I set a clock I don\u2019t trust. Start there.' };
}
export function takeHint(s: EvidenceState): Outcome {
  const h = hintFor(s);
  return good({ ...s, hints: add(s.hints, h.key) }, 'Wren', h.text, s.hints.includes(h.key) ? 0 : -COST.hint);
}
