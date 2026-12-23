/** Rules of Case 04. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import type { Outcome as Told } from '../types.ts';
import { CULPRIT, LOOKUPS, MACHINES, filter, machineById, rhythm, send, type Filter, type Line, type Packet } from './wire.ts';

export const CLUES = ['card', 'leases'] as const;
/** The four things that have to be known before anything is unplugged. */
export const STEPS = ['heard', 'named', 'knocked'] as const;
export interface NetworkState {
  read: string[];
  /** The heartbeat has been picked out of the traffic. */
  heard: boolean;
  /** The name it calls has been found. */
  named: boolean;
  /** The way in has been found. */
  knocked: boolean;
  /** The right machine has been accused. */
  caught: boolean;
  wrong: string[];
  hints: string[];
  done: boolean;
}
export type Outcome = Told<NetworkState>;
export const blank = (): NetworkState => ({ read: [], heard: false, named: false, knocked: false, caught: false, wrong: [], hints: [], done: false });

export const POINTS = { clue: 5, heard: 50, named: 30, knocked: 40, caught: 50, done: 20 };
export const COST = { wrong: 5, hint: 5 };
export const MAX = CLUES.length * POINTS.clue + POINTS.heard + POINTS.named + POINTS.knocked + POINTS.caught + POINTS.done;

const strings = (v: unknown, ok: (s: string) => boolean): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
/** Rebuild a state from a save, dropping anything that does not belong or could not have happened. */
export function restore(saved: unknown): NetworkState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof NetworkState, unknown>>;
  const heard = s.heard === true, named = heard && s.named === true, knocked = heard && s.knocked === true, caught = named && knocked && s.caught === true;
  return {
    read: strings(s.read, (r) => (CLUES as readonly string[]).includes(r)), heard, named, knocked, caught,
    wrong: strings(s.wrong, (w) => /^(scope|name|accuse|act):/.test(w)), hints: strings(s.hints, () => true), done: caught && s.done === true,
  };
}
const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);
const good = (state: NetworkState, title: string, text: string, points = 0): Outcome => ({ state, ok: true, title, text, points });
const refuse = (state: NetworkState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });
const bad = (state: NetworkState, key: string, title: string, text: string): Outcome => ({ state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: state.wrong.includes(key) ? 0 : -COST.wrong });
export const study = (s: NetworkState, what: string): NetworkState => ({ ...s, read: add(s.read, what) });

/** Say that what is on the scope now is the heartbeat. */
export function lock(s: NetworkState, f: Filter): Outcome {
  const r = rhythm(filter(f));
  if (s.heard) return refuse(s, 'Already locked', 'You have the heartbeat. Now find out who it calls, and how they got in.');
  if (r.calls < 6) return refuse(s, 'Too few to tell', 'A handful of calls has no rhythm. Open the dials a little.');
  if (r.from.length > 1) return refuse(s, 'A crowd', `${r.from.length} machines are talking at once. A heartbeat comes from one of them.`);
  if (!r.steady) return refuse(s, 'No rhythm', `The gaps run from ${r.shortest} to ${r.longest} seconds. Either this is people at work, or something steady is hidden underneath them. Can you tell its calls apart by their door or their size?`);
  if (r.from[0] === CULPRIT.address) return good({ ...s, heard: true }, 'That\u2019s the heartbeat', `${r.calls} calls, every one ${r.sizes[0]} bytes, exactly ${r.longest} seconds apart, on the same door as everybody\u2019s ordinary web traffic. It began at 02:51. Programs that wait for orders call home like this. It is known as beaconing.`, POINTS.heard);
  const who = MACHINES.find((m) => m.address === r.from[0])!;
  return bad(s, `scope:${who.id}`, 'Steady, but honest', who.id === 'mast' ? 'Every sixty seconds, but on the readings door, and it was doing this long before the breach. This is the weather. Being regular isn\u2019t a crime.' : 'Every five minutes, asking for the right time. That is what clocks do. It was doing this before the breach, too.');
}
/** Say that a name in the log is the one the heartbeat calls. */
export function accuseName(s: NetworkState, id: string): Outcome {
  const l = LOOKUPS.find((x) => x.id === id)!;
  if (!s.heard) return refuse(s, 'Not yet', 'You don\u2019t know what you are looking for. Find the heartbeat on the scope, and note where it goes.');
  if (s.named) return refuse(s, 'Already found', 'The heartbeat calls line9.quiet-harbour.example.');
  return l.bad ? good({ ...s, named: true }, 'That\u2019s who it calls', l.why, POINTS.named) : bad(s, `name:${id}`, 'Not that name', l.why);
}
/** Send one packet from the call box. Practice is free; only the door that let CAVE-IN in moves the case on. */
export function call(s: NetworkState, line: Line, packet: Packet, machine: string, port: number): Outcome & { line: Line; reply: string | null } {
  const r = send(line, packet, machine, port), through = r.line === 'open' && line !== 'open';
  if (!through) return { ...(r.reply === 'RST' ? refuse(s, 'Reset', r.said) : good(s, r.reply ?? 'Sent', r.said)), line: r.line, reply: r.reply };
  if (machine !== CULPRIT.id || port !== 23) return { ...good(s, 'Connected', 'A proper conversation, through a door that is meant to be there. Check it against Patch\u2019s card.'), line: r.line, reply: r.reply };
  if (!s.heard) return { ...good(s, 'Connected', 'That door isn\u2019t on Patch\u2019s card. Odd. But an open door alone proves nothing. Find the heartbeat on the scope first.'), line: r.line, reply: r.reply };
  return { ...good({ ...s, knocked: true }, 'That\u2019s how they got in', 'A remote control door nobody knew about, still on its factory password. The last visitor came at 02:49, two minutes before the first heartbeat.', s.knocked ? 0 : POINTS.knocked), line: r.line, reply: r.reply };
}
export const ready = (s: NetworkState): boolean => STEPS.every((k) => s[k]);
/** Say that a machine in this room is the one. */
export function accuse(s: NetworkState, id: string): Outcome {
  if (!ready(s)) return refuse(s, 'Not sure enough', 'Patch said it: watch first, cut second. Find the heartbeat, the name it calls and the way in before you accuse anything.');
  if (s.caught) return refuse(s, 'You have it already', `It is the ${CULPRIT.name}.`);
  if (id === CULPRIT.id) return good({ ...s, caught: true }, 'This is the one', 'The heartbeat came from 10.4.0.23. At 02:51 that address was lent to the machine stamped 5E-C4. It is warm, it is polite, and it has been working for CAVE-IN all night.', POINTS.caught);
  const m = machineById(id);
  return bad(s, `accuse:${id}`, 'Wrong machine', id === 'printer' ? 'It did hold 10.4.0.23, but only until the lights flickered at 02:46. The heartbeat began at 02:51. An address is only lent, so always ask who had it at the time.' : `The stamp here is ${m.tag}. Check the lease board: who had the heartbeat\u2019s address at 02:51?`);
}
export const ACTIONS: { id: string; name: string; right?: boolean; why: string }[] = [
  { id: 'power', name: 'Switch it off at the wall', why: 'Everything it was told tonight is in its memory, and memory goes when the power does. Wren would never forgive you.' },
  { id: 'cable', right: true, name: 'Pull the network cable, and leave the power on', why: 'It can\u2019t call out, it can\u2019t be told anything new, and everything it remembers is still there to be read.' },
  { id: 'wipe', name: 'Delete the program and carry on', why: 'You would be cleaning up the scene before anyone has looked at it. And how would you know you had found all of it?' },
  { id: 'block', name: 'Block 203.0.113.77 and leave it plugged in', why: 'It has already moved to another address once tonight. Block one, and it asks for the name again and calls the next.' },
];
export function contain(s: NetworkState, id: string): Outcome {
  if (!s.caught) return refuse(s, 'Not yet', 'Be sure which machine it is first.');
  const a = ACTIONS.find((x) => x.id === id)!;
  return a.right ? good({ ...s, done: true }, 'The line goes quiet', a.why, POINTS.done) : bad(s, `act:${id}`, 'Not like that', a.why);
}

export function result(s: NetworkState): Result {
  const earned = s.read.length * POINTS.clue + (['heard', 'named', 'knocked', 'caught', 'done'] as const).reduce((n, k) => n + (s[k] ? POINTS[k] : 0), 0);
  return { score: Math.max(0, earned - s.wrong.length * COST.wrong - s.hints.length * COST.hint), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}
/** A nudge towards where to look, never the setting or the name. */
export function hintFor(s: NetworkState, at: 'scope' | 'names' | 'box' | null): { key: string; text: string } {
  if (s.caught) return { key: 'act', text: 'Think about what we need afterwards. I want it quiet, not empty.' };
  if (ready(s)) return s.read.includes('leases') ? { key: 'caught', text: 'Addresses get passed around in here like biscuits. Look at when the heartbeat started, then see who was holding that address by then. Then go and read some stamps.' } : { key: 'leases', text: 'An address isn\u2019t a machine. I lend them out. The lease board says who had which, and when.' };
  if (!s.heard) return s.read.includes('card') ? { key: 'heard', text: 'Go through the machines one at a time and watch the gaps. If one looks busy, it might be doing two things at once. Split them by size.' } : { key: 'card', text: 'Learn what normal looks like first. My card on the wall says what every machine is meant to be doing. Some of them are meant to be regular.' };
  if (at === 'box' ? !s.knocked : s.named) return { key: 'knocked', text: 'Say hello, wait, then answer. Three steps. Try the machine you\u2019re worried about, and look for a door that isn\u2019t on my card.' };
  return { key: 'named', text: 'The scope tells you where the heartbeat went. It went to two places. See which name in the log gave out both.' };
}
export function takeHint(s: NetworkState, at: 'scope' | 'names' | 'box' | null): Outcome {
  const h = hintFor(s, at);
  return good({ ...s, hints: add(s.hints, h.key) }, 'Patch', h.text, s.hints.includes(h.key) ? 0 : -COST.hint);
}
