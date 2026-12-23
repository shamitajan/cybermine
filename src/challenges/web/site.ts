/**
 * The Pavilion's website, in miniature. These few functions stand in for a database, a page and a login.
 * They only ever compare strings: nothing here runs what the player writes, and nothing leaves the game.
 */
export type ThreadId = 'desk' | 'board' | 'door';
/** A stretch of text and how the machine takes it: as words, as an instruction, or not at all. */
export interface Piece { text: string; as: 'words' | 'order' | 'ignored' }
const join = (pieces: Piece[]): Piece[] => pieces.reduce<Piece[]>((out, p) => {
  const last = out.at(-1);
  if (last?.as === p.as) last.text += p.text; else if (p.text) out.push({ ...p });
  return out;
}, []);

// --- The booking desk: a name dropped into the middle of a database question ---

export interface Booking { name: string; seat: string }
export const BOOKINGS: Booking[] = [
  { name: 'Silka', seat: 'Keeper. Every door.' }, { name: 'Fen', seat: 'Row 2, by the lanterns' }, { name: 'Nell O\'Hara', seat: 'Row 1, on the aisle' },
  { name: 'Orla', seat: 'Row 4, with a cushion' }, { name: 'Juno', seat: 'Standing, near the exit' },
];
export const QUERY = ['SELECT * FROM bookings WHERE name = \'', '\''] as const;
/** How the desk reads a name once it has been dropped between the two quotation marks. */
export function readName(name: string): Piece[] {
  const out: Piece[] = [];
  let words = true;
  for (let i = 0; i < name.length; i++) {
    if (words && name.startsWith('\'\'', i)) { out.push({ text: '\'\'', as: 'words' }); i++; }
    else if (name[i] === '\'') { words = !words; out.push({ text: '\'', as: 'order' }); }
    else if (!words && name.startsWith('--', i)) { out.push({ text: name.slice(i), as: 'ignored' }); break; }
    else out.push({ text: name[i]!, as: words ? 'words' : 'order' });
  }
  return join(out);
}
export interface Answer { rows: Booking[]; error?: string }
type Token = { word: string } | { text: string };
/** Answers "name = '…'", joined by AND and OR, and nothing else. */
export function ask(name: string): Answer {
  const query = `name = '${name}'`, tokens: Token[] = [], fail = (error: string): Answer => ({ rows: [], error });
  for (let i = 0; i < query.length;) {
    if (query[i] === ' ') { i++; continue; }
    if (query.startsWith('--', i)) break;
    if (query[i] === '\'') {
      let text = '';
      for (i++; ; i++) {
        if (i >= query.length) return fail('A quotation mark is opened and never closed.');
        if (query[i] !== '\'') text += query[i]; else if (query[i + 1] === '\'') { text += '\''; i++; } else break;
      }
      i++;
      tokens.push({ text });
    } else {
      const word = /^(=|[^\s'=]+)/.exec(query.slice(i))![0];
      i += word.length;
      tokens.push({ word });
    }
  }
  const either: [Token, Token][][] = [[]];
  for (let i = 0; i < tokens.length; i += 4) {
    const [a, eq, b, then] = tokens.slice(i, i + 4), side = (t?: Token) => !!t && ('text' in t || t.word === 'name');
    if (!side(a) || !(eq && 'word' in eq && eq.word === '=') || !side(b)) return fail('That is not a question the desk can follow.');
    either.at(-1)!.push([a!, b!]);
    if (!then) break;
    if (!('word' in then) || !['AND', 'OR'].includes(then.word) || i + 4 >= tokens.length) return fail('That is not a question the desk can follow.');
    if (then.word === 'OR') either.push([]);
  }
  const value = (t: Token, r: Booking) => ('text' in t ? t.text : r.name);
  return { rows: BOOKINGS.filter((r) => either.some((all) => all.every(([a, b]) => value(a, r) === value(b, r)))) };
}

// --- The notice board: a note read aloud by a spider that takes orders ---

export interface Reading { pieces: Piece[]; says: string; does: string[] }
export function readNote(note: string): Reading {
  const pieces: Piece[] = [], does: string[] = [], at = /<script>(.*?)<\/script>|<script>.*$|<\/?(?:b|script)>/g;
  let from = 0;
  for (const m of note.matchAll(at)) {
    pieces.push({ text: note.slice(from, m.index), as: 'words' }, { text: m[0], as: 'order' });
    if (m[1]?.trim()) does.push(m[1].trim());
    from = m.index + m[0].length;
  }
  pieces.push({ text: note.slice(from), as: 'words' });
  return { pieces: join(pieces), says: pieces.filter((p) => p.as === 'words').map((p) => p.text).join(''), does };
}
export const BELL = 'ringBell()';

// --- The staff door: a name and a password ---

export const KEEPER = { name: 'silka', password: 'pavilion' };
export type Knock = 'nobody' | 'wrong' | 'in';
export const knock = (name: string, password: string): Knock => (name !== KEEPER.name ? 'nobody' : password !== KEEPER.password ? 'wrong' : 'in');

// --- Mending: every mend is really tried on every visitor ---

export interface Trial { who: string; sent: string; ok: boolean; saw: string }
export interface Mend { id: string; name: string; code: string; right?: boolean; why: string }

export const MENDS: Record<ThreadId, Mend[]> = {
  desk: [
    { id: 'quotes', name: 'Turn away any name with a quotation mark', code: 'if name has \' then refuse', why: 'It stops the trick, and it stops Nell O\u2019Hara too. A mend that shuts out honest guests isn\u2019t finished.' },
    { id: 'or', name: 'Turn away any name with the word OR', code: 'if name has OR then refuse', why: 'There are many ways to say the same thing. Leave out OR and simply end the sentence early, and the desk still obeys.' },
    { id: 'separate', right: true, name: 'Ask the question first, hand over the name after', code: 'WHERE name = ?   and separately: name', why: 'This is a parameterised query. The question is settled before the name arrives, so a name can only ever be a name.' },
    { id: 'quiet', name: 'Stop showing error messages', code: 'on error, show nothing', why: 'Worth doing, but it only hides the hole. The desk still follows orders. It just no longer tells you when it trips.' },
  ],
  board: [
    { id: 'strip', name: 'Cut the word <script> out of every note', code: 'note = note without <script>', why: 'Hide one inside another, and cutting out the inner one joins the outer one together. Lists of bad words always have gaps.' },
    { id: 'page', name: 'Check the note on the guest\u2019s own page before it is sent', code: 'page: if note has <script> then don\u2019t send', why: 'Nobody has to use your page to send you something. A check on the guest\u2019s side is a courtesy, not a lock.' },
    { id: 'angle', name: 'Turn away any note with a < in it', code: 'if note has < then refuse', why: 'It stops the trick, and it also stops Dot, who only wanted to draw a heart.' },
    { id: 'escape', right: true, name: 'Write < as &lt; whenever a note is shown', code: 'show(escape(note))', why: 'This is output escaping. The spider now reads the marks aloud as marks. Anyone may write anything, and none of it is an order.' },
  ],
  door: [
    { id: 'limit', right: true, name: 'Make each wrong try wait longer than the last', code: 'after 5 wrong: wait, then wait longer', why: '312 guesses in forty seconds becomes 312 guesses in a month.' },
    { id: 'lockout', name: 'Shut a keeper out for good after one wrong try', code: 'after 1 wrong: lock for ever', why: 'One slip and Silka is locked out of her own pavilion. Worse, anybody could do it to her on purpose.' },
    { id: 'same', right: true, name: 'Give the same answer whatever was wrong', code: 'say "Name or password not right"', why: 'The door no longer tells strangers which names are real.' },
    { id: 'hide', name: 'Move the staff door to a secret address', code: '/staff becomes /staff-7', why: 'Addresses get out. A door that only works while nobody knows about it isn\u2019t a lock.' },
    { id: 'second', right: true, name: 'New long password, and a code from Silka\u2019s own pass', code: 'password + one-time code', why: 'A guessed or stolen password is no longer enough by itself.' },
    { id: 'monthly', name: 'Make Silka change her password every month', code: 'every 30 days: new password', why: 'People made to change a password often pick \u201cpavilion2\u201d. A long one that is changed when it leaks is safer.' },
  ],
};
type Show = { says: string; does: string[] } | null;
const DESK: Record<string, (name: string) => Answer | null> = {
  quotes: (n) => (n.includes('\'') ? null : ask(n)),
  or: (n) => (/\bor\b/i.test(n) ? null : ask(n)),
  separate: (n) => ({ rows: BOOKINGS.filter((b) => b.name === n) }),
  quiet: (n) => ({ rows: ask(n).rows }),
};
const BOARD: Record<string, (note: string, byHand: boolean) => Show> = {
  strip: (n) => readNote(n.replaceAll('<script>', '')),
  page: (n, byHand) => (!byHand && n.includes('<script>') ? null : readNote(n)),
  angle: (n) => (n.includes('<') ? null : readNote(n)),
  escape: (n) => ({ says: n, does: [] }),
};
const ATTACK = `<script>${BELL}</script>`;
/** Send honest guests and intruders through a page with these mends in place. */
export function tryMends(thread: ThreadId, mends: string[]): Trial[] {
  if (thread === 'door') {
    const on = (m: string) => mends.includes(m);
    return [
      { who: 'Intruder', sent: '312 guesses in forty seconds', ok: on('limit') || on('lockout'), saw: on('limit') || on('lockout') ? 'Stopped after a handful' : 'Every guess was answered' },
      { who: 'Intruder', sent: 'Tries names, to see which are real', ok: on('same'), saw: on('same') ? 'Learned nothing' : 'The door said which name was right' },
      { who: 'Intruder', sent: 'Has read the password over a shoulder', ok: on('second'), saw: on('second') ? 'Asked for a code, and had none' : 'Walked in' },
      { who: 'Silka', sent: 'Mistypes once, then gets it right', ok: !on('lockout'), saw: on('lockout') ? 'Locked out of her own pavilion' : 'Came in' },
    ];
  }
  const id = mends[0]!;
  if (thread === 'desk') return ([['Fen', 'Fen', true], ['Nell', 'Nell O\'Hara', true], ['Intruder', 'x\' OR \'a\'=\'a', false], ['Intruder', 'Silka\' --', false]] as const).map(([who, sent, honest]) => {
    const got = DESK[id]!(sent), n = got?.rows.length ?? 0;
    return { who, sent, ok: honest ? n === 1 && got!.rows[0]!.name === sent : n === 0, saw: !got ? 'Turned away' : n === 0 ? 'No booking found' : n === 1 ? `${got.rows[0]!.name}\u2019s booking` : `All ${n} bookings` };
  });
  return ([['Dot', 'I <3 the spider', true, false], ['Intruder', ATTACK, false, false], ['Intruder, without the page', ATTACK, false, true], ['Intruder', `<scr<script>ipt>${BELL}</script>`, false, false]] as const).map(([who, sent, honest, byHand]) => {
    const got = BOARD[id]!(sent, byHand), rang = !!got?.does.length;
    return { who, sent, ok: honest ? got?.says === sent : !rang, saw: !got ? 'Turned away' : rang ? 'The spider obeyed. The bell rang' : 'Read aloud, and nothing else' };
  });
}
