/** Rules of Case 01. Pure functions over a small saved state, so every rule can be tested without a screen. */
import type { Result } from '../../core/score.ts';
import { ACTIONS, DIRECTORY, MAILS, REASONS, mailById, partOf, type Reason, type Verdict } from './mail.ts';

export interface InboxState {
  /** Room records the player has read. */
  read: string[];
  /** Parts examined under the lens, as mail/part. */
  seen: string[];
  /** Parts correctly stamped as evidence. */
  stamps: string[];
  /** Messages correctly sorted. */
  sorted: string[];
  /** Every distinct mistake. Repeating one is never charged twice. */
  wrong: string[];
  hints: string[];
  /** The report has named the right message. */
  named: boolean;
  done: boolean;
}
export const blank = (): InboxState => ({ read: [], seen: [], stamps: [], sorted: [], wrong: [], hints: [], named: false, done: false });

export const POINTS = { stamp: 10, sort: 10, report: 30 };
export const COST = { stamp: 5, sort: 10, report: 10, hint: 5 };
export const EVIDENCE = MAILS.flatMap((m) => m.parts.filter((p) => p.reason).map((p) => `${m.id}/${p.id}`));
export const MAX = EVIDENCE.length * POINTS.stamp + MAILS.length * POINTS.sort + POINTS.report;
/** The message that gave the gate away. */
export const CULPRIT = 'gate';

const strings = (v: unknown, ok: (s: string) => boolean): string[] => (Array.isArray(v) ? [...new Set(v.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
const PARTS = new Set(MAILS.flatMap((m) => m.parts.map((p) => `${m.id}/${p.id}`)));
/** Rebuild a state from a save, dropping anything that does not belong. */
export function restore(saved: unknown): InboxState {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof InboxState, unknown>>;
  return {
    read: strings(s.read, (r) => ['directory', 'doorlog', 'notice'].includes(r)),
    seen: strings(s.seen, (p) => PARTS.has(p)),
    stamps: strings(s.stamps, (p) => EVIDENCE.includes(p)),
    sorted: strings(s.sorted, (id) => MAILS.some((m) => m.id === id)),
    wrong: strings(s.wrong, (w) => /^(stamp|sort|report):/.test(w)),
    hints: strings(s.hints, () => true),
    named: s.named === true, done: s.done === true,
  };
}
const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);

/** What the player is told after an action. */
export interface Outcome { state: InboxState; ok: boolean; title: string; text: string; points: number }
const good = (state: InboxState, title: string, text: string, points = 0): Outcome => ({ state, ok: true, title, text, points });
function bad(state: InboxState, key: string, title: string, text: string): Outcome {
  const repeat = state.wrong.includes(key), kind = key.split(':')[0] as 'stamp' | 'sort' | 'report';
  return { state: { ...state, wrong: add(state.wrong, key) }, ok: false, title, text, points: repeat ? 0 : -COST[kind] };
}
const refuse = (state: InboxState, title: string, text: string): Outcome => ({ state, ok: false, title, text, points: 0 });

export const readRecord = (s: InboxState, id: string): InboxState => ({ ...s, read: add(s.read, id) });
export const examine = (s: InboxState, mail: string, part: string): InboxState => ({ ...s, seen: add(s.seen, `${mail}/${part}`) });
export const unexamined = (s: InboxState, mail: string) => mailById(mail).parts.filter((p) => !s.seen.includes(`${mail}/${p.id}`));

export function stamp(s: InboxState, mail: string, part: string, reason: Reason): Outcome {
  const key = `${mail}/${part}`, p = partOf(mail, part), name = REASONS.find((r) => r.id === reason)!.name;
  if (!s.seen.includes(key)) return refuse(s, 'Look first', 'Put it under the lens before you stamp it.');
  if (s.stamps.includes(key)) return refuse(s, 'Already evidence', p.why);
  if (p.reason === reason) return good({ ...s, stamps: add(s.stamps, key) }, `Evidence: ${name}`, p.why, POINTS.stamp);
  const id = `stamp:${key}:${reason}`;
  if (p.reason) return bad(s, id, 'Wrong stamp', 'There is something to find here, but these facts don\u2019t show that. Read them again: what do they actually prove?');
  return bad(s, id, 'Nothing wrong here', p.why);
}

export function sort(s: InboxState, mail: string, verdict: Verdict): Outcome {
  const m = mailById(mail), left = unexamined(s, mail).length;
  if (s.sorted.includes(mail)) return refuse(s, 'Already sorted', m.verdict);
  if (left) return refuse(s, 'Not yet', `Examine the whole message before you decide. ${left} ${left === 1 ? 'part is' : 'parts are'} still unchecked.`);
  if (verdict === 'quarantine') {
    if (!m.bad) return bad(s, `sort:${mail}:quarantine`, 'That was a real message', `${m.verdict} Quarantining good mail costs people their work, and teaches them to stop reporting.`);
    if (!s.stamps.some((k) => k.startsWith(`${mail}/`))) return bad(s, `sort:${mail}:guess`, 'A guess isn\u2019t a finding', 'Nothing in this message is stamped. Show what is wrong with it, then quarantine it.');
    return good({ ...s, sorted: add(s.sorted, mail) }, 'Quarantined', m.verdict, POINTS.sort);
  }
  if (m.bad) return bad(s, `sort:${mail}:deliver`, 'Stopped at the door', 'You nearly delivered a trap. Something in this message doesn\u2019t agree with itself. Look at the facts again.');
  return good({ ...s, sorted: add(s.sorted, mail) }, 'Delivered', m.verdict, POINTS.sort);
}

export const allSorted = (s: InboxState): boolean => s.sorted.length === MAILS.length;
/** The report needs every message sorted and the time of the breach known. */
export const canReport = (s: InboxState): boolean => allSorted(s) && s.read.includes('doorlog');

export function name(s: InboxState, mail: string): Outcome {
  if (!canReport(s)) return refuse(s, 'Not yet', 'Sort every message and read the door log first.');
  if (mail === CULPRIT) return good({ ...s, named: true }, 'That\u2019s the one', 'It asked for the door code. The mail room shows a reply at 02:44, and the door log shows that code opening the gate at 02:47.');
  return bad(s, `report:${mail}`, 'The times don\u2019t fit', `It is a trap, but not the one that worked. Mail room record: ${mailById(mail).trace} Compare that with the door log.`);
}
export function file(s: InboxState, actions: string[]): Outcome {
  if (!s.named) return refuse(s, 'Not yet', 'Name the message first.');
  const slip = ACTIONS.find((a) => !a.right && actions.includes(a.id));
  if (slip) return bad(s, `report:${slip.id}`, `Not that: ${slip.text.toLowerCase().replace('pip', 'Pip')}`, slip.why);
  const missing = ACTIONS.filter((a) => a.right && !actions.includes(a.id)).length;
  if (missing) return refuse(s, 'Something is missing', `Nothing you chose is wrong, but ${missing === 1 ? 'one more step is' : `${missing} more steps are`} needed to make the island safe.${s.read.includes('notice') ? '' : ' The notice board has the procedure.'}`);
  return good({ ...s, done: true }, 'Report filed', 'Chief Brandt has the evidence, the messages are safe, and the stolen code no longer works.', POINTS.report);
}

export function result(s: InboxState): Result {
  const lost = s.wrong.reduce((n, w) => n + COST[w.split(':')[0] as 'stamp' | 'sort' | 'report'], 0);
  const score = s.stamps.length * POINTS.stamp + s.sorted.length * POINTS.sort + (s.done ? POINTS.report : 0) - lost - s.hints.length * COST.hint;
  return { score: Math.max(0, score), max: MAX, hints: s.hints.length, mistakes: s.wrong.length };
}

/** A nudge towards where to look, never what to conclude. `open` is the message on screen, if any. */
export function hintFor(s: InboxState, open: string | null): { key: string; text: string } {
  if (!s.read.includes('directory')) return { key: 'directory', text: 'Anyone can type any name on an envelope. I keep everybody\u2019s real address in the green cabinet. The lens will compare them once you\u2019ve read it.' };
  if (s.named) return { key: 'actions', text: 'The notice board has the steps I should have followed. My code got out, so think about that one too.' };
  if (canReport(s)) return { key: 'culprit', text: 'The door log says when my code was sent out. Each message has a mail room record at the bottom. See which one lines up.' };
  if (allSorted(s)) return { key: 'doorlog', text: 'You need to know when it happened. The door log is on the stand on the right.' };
  const mail = open && !s.sorted.includes(open) ? open : MAILS.find((m) => !s.sorted.includes(m.id))!.id, m = mailById(mail);
  if (unexamined(s, mail).length) return { key: `look:${mail}`, text: `In \u201c${m.subject}\u201d, there are still bits you haven\u2019t put under the lens. The underlined ones.` };
  const next = m.parts.find((p) => p.reason && !s.stamps.includes(`${mail}/${p.id}`));
  if (next) {
    const where = { sender: 'who it says it\u2019s from. Read the address one letter at a time, and the sender check too', link: 'the link. Read where it goes from the right-hand end', file: 'the attachment. Read its full name, right to the end', phrase: 'how the words make you feel, and what they want from you' }[next.kind];
    return { key: `part:${mail}/${next.id}`, text: `In \u201c${m.subject}\u201d, I\u2019d look again at ${where}.` };
  }
  return m.bad
    ? { key: `sort:${mail}`, text: `You\u2019ve found all there is to find in \u201c${m.subject}\u201d. What do your stamps tell you?` }
    : { key: `sort:${mail}`, text: `Check \u201c${m.subject}\u201d against the cabinet and see if anything disagrees. Not every letter is out to get us.` };
}
export function takeHint(s: InboxState, open: string | null): Outcome {
  const h = hintFor(s, open), fresh = !s.hints.includes(h.key);
  return good({ ...s, hints: add(s.hints, h.key) }, 'Pip', h.text, fresh ? -COST.hint : 0);
}
/** What the staff directory says about an address. */
export const listing = (address: string): string => DIRECTORY.find(([, a]) => a === address)?.[0] ?? 'Not listed';
