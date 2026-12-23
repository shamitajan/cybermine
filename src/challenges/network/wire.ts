/**
 * One night of traffic at Relay Point, and a pretend network to test it on. Everything is invented:
 * outside addresses come from the ranges set aside for examples, and no connection is ever made.
 */
export interface Machine { id: string; name: string; tag: string; address: string }
/** The hardware tag is stamped on the machine. The address is only lent to it. */
export const MACHINES: Machine[] = [
  { id: 'mast', name: 'weather mast', tag: '3A-07', address: '10.4.0.5' },
  { id: 'clock', name: 'master clock', tag: '1C-60', address: '10.4.0.8' },
  { id: 'printer', name: 'ticket printer', tag: '7F-22', address: '10.4.0.14' },
  { id: 'dish', name: 'dish controller', tag: '9D-31', address: '10.4.0.31' },
  { id: 'urn', name: 'tea urn', tag: '5E-C4', address: '10.4.0.23' },
];
export const machineById = (id: string): Machine => MACHINES.find((m) => m.id === id)!;
export const CULPRIT = machineById('urn');
/** Before the lights flickered at 02:46 the printer and the urn had each other's addresses. */
export const LEASES: { from: string; rows: [string, string][] }[] = [
  { from: 'Until 02:46', rows: [['10.4.0.5', '3A-07'], ['10.4.0.8', '1C-60'], ['10.4.0.14', '5E-C4'], ['10.4.0.23', '7F-22'], ['10.4.0.31', '9D-31']] },
  { from: 'From 02:46, after the lights flickered', rows: MACHINES.map((m): [string, string] => [m.address, m.tag]).sort((a, b) => Number(a[0].split('.')[3]) - Number(b[0].split('.')[3])) },
];

// --- The scope: every connection between 02:30 and 03:30 ---

/** `at` is seconds after 02:30. */
export interface Call { at: number; from: string; to: string; port: number; size: number }
export const WINDOW = 3600;
export const clock = (at: number): string => { const m = 150 + Math.floor(at / 60); return `0${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
export const PORTS: { port: number; what: string }[] = [
  { port: 25, what: 'Mail' }, { port: 123, what: 'Clock time' }, { port: 443, what: 'Web, private' }, { port: 8080, what: 'Weather readings' },
];
export const SIZES = [
  { id: 'small', name: 'Under 500', min: 0, max: 499 }, { id: 'middle', name: '500 to 5,000', min: 500, max: 5000 }, { id: 'large', name: 'Over 5,000', min: 5001, max: Infinity },
] as const;
export type SizeId = (typeof SIZES)[number]['id'];

/** A fixed, repeatable scatter, so the night is the same for everyone. */
function dice(seed: number): () => number {
  let s = seed;
  return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}
const every = (from: string, to: (at: number) => string, port: number, size: number, start: number, gap: number): Call[] => Array.from({ length: Math.ceil((WINDOW - start) / gap) }, (_, i) => ({ at: start + i * gap, from, to: to(start + i * gap), port, size }));
function people(seed: number, n: number, from: string, port: number, places: string[], min: number, max: number, start = 0, end = WINDOW): Call[] {
  const roll = dice(seed);
  return Array.from({ length: n }, () => ({ at: Math.floor(start + roll() * (end - start)), from, to: places[Math.floor(roll() * places.length)]!, port, size: Math.floor(min + roll() ** 2 * (max - min)) }));
}
const FLICKER = 16 * 60, ANSWERED = 21 * 60;
/** Where the hidden name pointed: one place at first, another half an hour later. */
export const HIDEOUTS = ['203.0.113.77', '203.0.113.140'] as const;
export const CALLS: Call[] = [
  ...every('10.4.0.5', () => '198.51.100.20', 8080, 148, 12, 60),
  ...every('10.4.0.8', () => '198.51.100.4', 123, 76, 40, 300),
  ...every('10.4.0.23', (at) => HIDEOUTS[at < 50 * 60 ? 0 : 1], 443, 312, ANSWERED, 60),
  // The printer held 10.4.0.23 until the lights flickered, and 10.4.0.14 afterwards. The urn did the opposite.
  ...people(11, 16, '10.4.0.23', 443, ['198.51.100.31', '198.51.100.32'], 900, 30000, 0, FLICKER),
  ...people(12, 30, '10.4.0.14', 443, ['198.51.100.31', '198.51.100.32'], 200, 30000, FLICKER),
  ...people(13, 12, '10.4.0.14', 25, ['198.51.100.25'], 700, 9000, FLICKER),
  ...people(14, 3, '10.4.0.14', 443, ['198.51.100.61'], 1400, 4000, 0, FLICKER),
  ...people(15, 5, '10.4.0.23', 443, ['198.51.100.61', '198.51.100.62'], 1400, 4000, FLICKER),
  ...people(16, 34, '10.4.0.31', 443, ['198.51.100.71', '198.51.100.72', '198.51.100.73'], 180, 14000),
  ...people(17, 9, '10.4.0.31', 25, ['198.51.100.25'], 300, 3000),
].sort((a, b) => a.at - b.at);

export interface Filter { from: string | null; port: number | null; size: SizeId | null }
export function filter(f: Filter): Call[] {
  const s = SIZES.find((x) => x.id === f.size);
  return CALLS.filter((c) => (!f.from || c.from === f.from) && (!f.port || c.port === f.port) && (!s || (c.size >= s.min && c.size <= s.max)));
}
export interface Rhythm { calls: number; from: string[]; to: string[]; ports: number[]; sizes: number[]; shortest: number; longest: number; steady: boolean }
/** What a watcher would write down about a set of calls. */
export function rhythm(calls: Call[]): Rhythm {
  const gaps = calls.slice(1).map((c, i) => c.at - calls[i]!.at), uniq = <T>(v: T[]): T[] => [...new Set(v)], shortest = gaps.length ? Math.min(...gaps) : 0, longest = gaps.length ? Math.max(...gaps) : 0;
  return { calls: calls.length, from: uniq(calls.map((c) => c.from)), to: uniq(calls.map((c) => c.to)), ports: uniq(calls.map((c) => c.port)), sizes: uniq(calls.map((c) => c.size)), shortest, longest, steady: gaps.length >= 5 && shortest === longest };
}

// --- The name log: who asked DNS for what ---

export interface Lookup { id: string; time: string; from: string; name: string; answer: string; first: string; bad?: boolean; why: string }
export const LOOKUPS: Lookup[] = [
  { id: 'weather', time: '02:30', from: '10.4.0.5', name: 'readings.weather.example', answer: '198.51.100.20', first: 'Six years ago', why: 'The mast sends its readings there. That is its whole job.' },
  { id: 'tea-a', time: '02:47', from: '10.4.0.23', name: 'orders.fresh-tea.example', answer: '198.51.100.61', first: 'Two years ago', why: 'The urn ordering more tea. A machine that has been taken over often keeps doing its day job. It makes a good disguise.' },
  { id: 'line-a', time: '02:50', from: '10.4.0.23', name: 'line9.quiet-harbour.example', answer: HIDEOUTS[0], first: 'Today, 02:49', bad: true, why: 'One minute old when it was first asked for. Half an hour later the same name gives a different address. CAVE-IN can move house whenever it likes, and the caller only has to remember the name.' },
  { id: 'mail', time: '02:58', from: '10.4.0.14', name: 'post.cybermine.example', answer: '198.51.100.25', first: 'Nine years ago', why: 'Our own post office. Dull, old and honest.' },
  { id: 'tea-b', time: '03:05', from: '10.4.0.23', name: 'orders.fresh-tea.example', answer: '198.51.100.62', first: 'Two years ago', why: 'This name changed its address too. Busy, honest names do that. The change alone proves nothing. Look at where the heartbeat went.' },
  { id: 'dish', time: '03:07', from: '10.4.0.31', name: 'bookings.relay.example', answer: '198.51.100.71', first: 'Four years ago', why: 'The dish picking up its bookings, including a private line in Silka\u2019s name. The booking was a lie, but the dish did just what it was told.' },
  { id: 'line-b', time: '03:20', from: '10.4.0.23', name: 'line9.quiet-harbour.example', answer: HIDEOUTS[1], first: 'Today, 02:49', bad: true, why: 'The same name as at 02:50, with a new address. Block one address and it simply asks again. CAVE-IN can move house, but the caller only has to remember the name.' },
];

// --- The call box: opening a connection by hand ---

export interface Door { port: number; name: string }
export const DOORS: Door[] = [{ port: 23, name: 'Remote control, old' }, { port: 80, name: 'Web, open' }, { port: 443, name: 'Web, private' }, { port: 8080, name: 'Readings' }];
/** The doors that answer on each machine. */
const OPEN: Record<string, number[]> = { mast: [8080], clock: [443], printer: [80, 443], dish: [443], urn: [23, 443] };
/** Patch's card: the doors that are supposed to answer. */
export const CARD: Record<string, number[]> = { ...OPEN, urn: [443] };
export type Packet = 'SYN' | 'ACK' | 'FIN';
export type Reply = 'SYN-ACK' | 'RST' | 'FIN-ACK' | null;
export type Line = 'idle' | 'half' | 'open';
/** A pocket TCP: SYN, then SYN-ACK, then ACK, and only then is there a conversation. */
export function send(line: Line, packet: Packet, machine: string, port: number): { line: Line; reply: Reply; said: string } {
  const listening = OPEN[machine]!.includes(port);
  if (packet === 'SYN') {
    if (line === 'open') return { line, reply: null, said: 'You are already talking. There is no need to introduce yourself again.' };
    return listening ? { line: 'half', reply: 'SYN-ACK', said: '\u201cI hear you. Do you hear me?\u201d The machine is waiting for your answer.' } : { line: 'idle', reply: 'RST', said: '\u201cNobody here.\u201d That door is shut.' };
  }
  if (packet === 'ACK') {
    if (line === 'half') return { line: 'open', reply: null, said: 'Three steps, and the line is open.' };
    if (line === 'open') return { line, reply: null, said: 'Noted, politely.' };
    return { line: 'idle', reply: 'RST', said: '\u201cWe haven\u2019t met.\u201d You can\u2019t answer a greeting nobody gave you.' };
  }
  return line === 'open' ? { line: 'idle', reply: 'FIN-ACK', said: 'Both sides hang up.' } : { line: 'idle', reply: 'RST', said: 'There is nothing to hang up.' };
}
/** What a machine says once somebody is through the door. */
export function banner(machine: string, port: number): string {
  if (machine === 'urn' && port === 23) return 'TEA URN 2.1. NAME: admin. PASSWORD: admin. (factory setting, please change). LAST VISITOR: 02:49, no listed place.';
  if (machine === 'urn') return 'WATER 94 DEGREES. TEA LOW. HAVE A PLEASANT SHIFT.';
  return { mast: 'WIND NORTH-EAST 4. PRESSURE STEADY.', clock: 'LOCKED PANEL. KEEPERS ONLY.', printer: 'PAPER OK. INK LOW.', dish: 'LOCKED PANEL. KEEPERS ONLY.' }[machine]!;
}
