/** The night as its own records tell it: clocks that disagree, a memory full of programs, and cards for the story board. All invented. */

/** Minutes after midnight, as a clock would show them. */
export const clock = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const at = (t: string): number => { const [h, m] = t.split(':').map(Number); return h! * 60 + m!; };

// --- The clock bench ---

/** `at` is what the record itself says. `why` explains what the entry really was, for somebody who matched it wrongly. */
export interface Entry { id: string; at: number; text: string; why: string }
/** The tower clock is all brass. It has no wires, so nobody could reach it from outside. */
export const TOWER: Entry[] = [
  { id: 'bell', at: at('02:30'), text: 'The great bell is rung from the quay', why: 'The bell shook the whole island.' },
  { id: 'dip', at: at('02:46'), text: 'Every lamp dips, then recovers', why: 'The power went for four seconds, everywhere at once.' },
  { id: 'stop', at: at('02:47'), text: 'The gate opens. All six buildings seal. The hands stop', why: 'The seal came down on every building in the same minute.' },
];
export interface Tape { id: string; name: string; about: string; entries: Entry[]; /** Minutes to add to get the true time. */ shift: number; stamp: (m: number) => string; lesson: string }
export const TAPES: Tape[] = [
  {
    id: 'door', name: 'Archive door', about: 'A little printer in the door frame. It notes whatever the door feels.', shift: 60, stamp: clock,
    entries: [
      { id: 'shook', at: at('01:30'), text: 'Frame shook. Not a knock', why: 'A frame shakes when something enormous rings nearby.' },
      { id: 'slack', at: at('01:46'), text: 'Magnet lost its grip for four seconds', why: 'The magnet runs on electricity. For four seconds it had none.' },
      { id: 'sealed', at: at('01:47'), text: 'Told to lock. Locked', why: 'Every door on the island was told to lock when the gate opened.' },
      { id: 'cart', at: at('02:11'), text: 'Told to let go. Let go. Book cart rolls out', why: 'The door was ordered open here. That isn\u2019t a power cut. The tower has nothing to match it with.' },
    ],
    lesson: 'The door is one hour slow. Its shake, its slack magnet and its lock all land on the tower\u2019s three marks. One match is luck. Three is evidence.',
  },
  {
    id: 'catalogue', name: 'Catalogue', about: 'The archive\u2019s own computer. It lists every page that comes or goes.', shift: -60, stamp: clock,
    entries: [
      { id: 'lamp', at: at('03:38'), text: 'Reading lamp out, by hand', why: 'That was Wren going up to bed. One lamp, one switch, one hand.' },
      { id: 'dark', at: at('03:46'), text: 'All lamps out. Back after four seconds', why: 'Every lamp at once, for four seconds.' },
      { id: 'page', at: at('04:08'), text: 'One page added to LODE\u2019s reading pile', why: 'A page was filed. Nothing else on the island would have felt that.' },
      { id: 'wound', at: at('04:20'), text: 'Clock settings opened. By: Silka', why: 'That is the moment somebody moved this very clock. Silka was fast asleep.' },
    ],
    lesson: 'The catalogue is one hour fast. Somebody using Silka\u2019s name wound it forward and rewrote every stamp. A clock can be moved. The order of things, and the gaps between them, are much harder to fake.',
  },
  {
    id: 'urn', name: 'Tea urn memory', about: 'The urn never learned to tell the time. It counts minutes since it last woke up.', shift: at('02:46'), stamp: (m) => `+${clock(m)}`,
    entries: [
      { id: 'woke', at: 0, text: 'Woke up. Water still hot. Count starts again', why: 'It woke because its power went and came back. The water had no time to cool.' },
      { id: 'guest', at: 3, text: 'A guest at door 23. Knows the password', why: 'This is what Patch found: somebody walking in through the forgotten door.' },
      { id: 'call', at: 5, text: 'First call to line9', why: 'The first heartbeat. Case 04 told you when that was.' },
      { id: 'tea', at: 19, text: 'Tea running low. Ordered more', why: 'Only tea. The tower doesn\u2019t notice tea.' },
    ],
    lesson: 'The urn woke when the power came back, so its zero is 02:46. Many machines count from when they started. Find out when that was, and every count becomes a time.',
  },
];
export const tapeById = (id: string): Tape => TAPES.find((t) => t.id === id)!;

// --- The memory cabinet ---

/** One program in the urn's memory. Names are only labels, and anybody can write a label. */
export interface Program { pid: number; name: string; parent: number | null; at: number; holds: string; bad?: boolean }
export const PROGRAMS: Program[] = [
  { pid: 1, name: 'kettle', parent: null, at: 0, holds: 'The heating coil' },
  { pid: 4, name: 'doorman', parent: 1, at: 0, holds: 'Doors 23 and 443' },
  { pid: 19, name: 'guest', parent: 4, at: 3, holds: 'A keyboard, somewhere far away', bad: true },
  { pid: 22, name: 'tea-timer', parent: 19, at: 5, holds: 'An open line to 203.0.113.77', bad: true },
  { pid: 31, name: 'descaler', parent: 22, at: 22, holds: 'One page of writing, and Silka\u2019s pass', bad: true },
  { pid: 34, name: 'drip-tray', parent: 22, at: 25, holds: 'Silka\u2019s pass', bad: true },
  { pid: 7, name: 'pantry', parent: 1, at: 1, holds: 'The tea order book' },
  { pid: 30, name: 'descaler', parent: 1, at: 22, holds: 'The water pipe' },
  { pid: 33, name: 'filter', parent: 1, at: 25, holds: 'The water pipe' },
];
export const programById = (pid: number): Program => PROGRAMS.find((p) => p.pid === pid)!;
export interface Deed { id: string; text: string; pid: number; why: string }
/** Things that are known to have happened, each by its true time. */
export const DEEDS: Deed[] = [
  { id: 'typed', text: 'At 02:49 somebody typed commands into the urn', pid: 19, why: 'Started by the doorman at the third minute, with a keyboard on the far end. Everything CAVE-IN did in here grew from this one.' },
  { id: 'beat', text: 'From 02:51 the urn calls home every minute', pid: 22, why: 'It calls itself a tea timer, but the guest started it, and no tea timer needs an open line to a stranger.' },
  { id: 'tea', text: 'At 03:05 the urn ordered more tea', pid: 7, why: 'It had been running since the first minute and did its job on time. A program can start long before the thing it does.' },
  { id: 'filed', text: 'At 03:08 a page joined LODE\u2019s reading pile', pid: 31, why: 'Two programs called descaler began in the same minute. One was started by the kettle and holds a pipe. The other was started by the false tea timer, and holds a page. Same label, different family.' },
  { id: 'latch', text: 'At 03:11 the archive door was told to let go', pid: 34, why: 'The drip tray has no business with a door, or with Silka\u2019s pass. And look who started it.' },
];

// --- The story board ---

export interface Card { id: string; text: string; source: string; stamp: string; /** Where it belongs in the story, or null for a card that does not. */ place: number | null; why: string }
export const CARDS: Card[] = [
  { id: 'cart', text: 'The book cart carries the page to the Vault', source: 'Archive door', stamp: '02:11', place: 7, why: 'The page was there, but LODE hadn\u2019t read it yet. The cart changed that.' },
  { id: 'stick', text: 'Fen finds a memory stick by the lamp post', source: 'Fen\u2019s diary', stamp: '01:50', place: null, why: 'A trap, very likely. But Fen gave it to the Chief and nobody ever plugged it in. A trap nobody stepped in isn\u2019t part of the story.' },
  { id: 'urn', text: 'A guest walks into the tea urn', source: 'Tea urn memory', stamp: '+00:03', place: 3, why: 'By the forgotten door. The urn was the first machine they could sit in.' },
  { id: 'letter', text: 'A letter in the Chief\u2019s name asks Pip for the door code. Pip replies', source: 'Mail room', stamp: '02:44', place: 1, why: 'One wrong letter in the address. This was the first thing CAVE-IN did that worked, and everything after it needed it.' },
  { id: 'label', text: 'The page for LODE is written', source: 'The page\u2019s own label', stamp: '14 April', place: null, why: 'That is only what the label says, and whoever wrote the page wrote the label too. The catalogue saw the page arrive tonight. Believe the witness, not the suspect.' },
  { id: 'gate', text: 'The gate opens. Every building seals', source: 'Archive door', stamp: '01:47', place: 2, why: 'The loudest moment of the night. But the gate wasn\u2019t broken. It was opened with a good code. Somebody had already got that from somewhere.' },
  { id: 'page', text: 'A strange page is added to LODE\u2019s reading pile', source: 'Catalogue', stamp: '04:08', place: 6, why: 'This is where they were heading all along. That makes it the end of the road, not the start.' },
  { id: 'beat', text: 'The urn calls home for the first time', source: 'Tea urn memory', stamp: '+00:05', place: 5, why: 'By now they were settled in and waiting for orders.' },
  { id: 'tea', text: 'More tea is ordered', source: 'Tea urn memory', stamp: '+00:19', place: null, why: 'The urn doing its proper job. It is true, it is on time, and it has nothing to do with this.' },
  { id: 'silka', text: 'A program guesses Silka\u2019s password', source: 'Pavilion log', stamp: '02:50', place: 4, why: 'They had to be on the island first. After this they could give orders in her name.' },
  { id: 'bell', text: 'The great bell gets everyone out of bed', source: 'Tower clock', stamp: '02:30', place: 0, why: 'It came first, but first isn\u2019t the same as the way in. Anybody on the quay may ring that bell. It opened nothing. It only made sure that Pip was tired, worried and at the desk.' },
];
export const cardById = (id: string): Card => CARDS.find((c) => c.id === id)!;
export const STORY: string[] = CARDS.filter((c) => c.place !== null).sort((a, b) => a.place! - b.place!).map((c) => c.id);
/** Clocks that were never wrong. The bench shows the rest. */
export const HONEST = ['Tower clock', 'Mail room', 'Pavilion log'];
