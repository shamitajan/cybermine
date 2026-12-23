import { useState } from 'react';
import { THREADS, allMended, blank, book, endPasses, login, mend, pin, restore, result, takeHint, trace, type Outcome, type WebState } from '../../challenges/web/case.ts';
import { PASSES, REQUESTS } from '../../challenges/web/records.ts';
import { MENDS, QUERY, ask, readName, readNote, tryMends, type Piece, type ThreadId, type Trial } from '../../challenges/web/site.ts';
import { emit } from '../../core/events.ts';
import { closeCase, getState, saveCase } from '../../core/store.ts';
import { useGame, useMenuKeys } from '../hooks.ts';
import { Paper, StatusNote, leave, type Note } from './parts.tsx';

const load = () => restore(getState().cases.web);
const save = (s: WebState) => saveCase('web', s);
const flawOf = (t: ThreadId) => THREADS.find((x) => x.id === t)!.flaw;

export function WebPanel({ panel }: { panel: string }) {
  return panel === 'reel' ? <Reel /> : panel === 'loom' ? <Loom /> : panel === 'passes' ? <Passes /> : panel === 'book' ? <PatternBook /> : <Site />;
}
function PatternBook() {
  return (
    <Paper title="Silka's pattern book" foot="On the last page, in pencil: the desk puts ' before a name and ' after it.">
      <div className="pages">
        <div><h3>Words and orders</h3><p>A machine reads one long line. Marks tell it where a guest&rsquo;s words begin and end. If a guest can write the marks, the guest can write the orders.</p><p>In a web address, some signs travel in disguise: <span className="address">%27</span> is a quotation mark, <span className="address">%3C</span> is &lt;, and + is a space.</p></div>
        <div><h3>Marks worth knowing</h3><dl className="marks"><dt>&apos;</dt><dd>the desk: words start, or stop</dd><dt>--</dt><dd>the desk: ignore the rest of the line</dd><dt>OR</dt><dd>the desk: either side will do</dd><dt>&lt;b&gt;</dt><dd>the board: say this in bold</dd><dt>&lt;script&gt;</dt><dd>the board: don&rsquo;t say this, do it</dd></dl></div>
      </div>
    </Paper>
  );
}

/** What every instrument in the pavilion shares: a heading, the score, the last thing said, and Silka. */
function useCase() {
  const s = restore(useGame((g) => g.cases.web)), [note, setNote] = useState<Note | null>(null);
  const act = (o: Outcome, sound: 'stamp' | 'select' = 'select') => { save(o.state); setNote(o); emit('sound', !o.ok ? (o.points < 0 ? 'wrong' : 'select') : o.points > 0 ? 'discover' : sound); return o; };
  return { s, note, setNote, act };
}
function Head({ title, s }: { title: string; s: WebState }) {
  return <header><h2>{title}</h2><p><span>Threads mended <b>{s.mended.length}/3</b></span><span>Points <b data-score>{result(s).score}</b></span></p><button onClick={leave} aria-label="Step away"><kbd>Esc</kbd> Leave</button></header>;
}
function Foot({ s, note, idle, on, act, again }: { s: WebState; note: Note | null; idle: string; on: ThreadId | null; act: (o: Outcome) => void; again: () => void }) {
  return <footer><StatusNote note={note} idle={s.done ? 'Case closed. Your best result is kept.' : idle} />{s.done ? <button onClick={() => { save(blank()); again(); }}>Work the case again</button> : <button onClick={() => act(takeHint(load(), on))}>Ask Silka <small>-5</small></button>}</footer>;
}

// --- The thread reel: last night's requests ---

function Reel() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [open, setOpen] = useState<string | null>(null), [glass, setGlass] = useState(false);
  const r = REQUESTS.find((q) => q.id === open), marked = !!r?.cut && s.traced.includes(r.cut), cleared = !!r && s.wrong.includes(`trace:${r.id}`);
  return (
    <section className="terminal weave" role="dialog" aria-label="The thread reel" ref={ref}>
      <Head title="Thread reel: every request last night" s={s} />
      <nav className="mails" aria-label="Requests">
        {REQUESTS.map((q, i) => <button key={q.id} data-request={q.id} {...(i === 0 ? { 'data-first': true } : {})} className={q.cut && s.traced.includes(q.cut) ? 'bad' : ''} aria-current={open === q.id} onClick={() => { emit('sound', 'open'); setOpen(q.id); setGlass(false); setNote(null); }}>
          <b>{q.time} <span className="address">{q.line}</span></b><small>{q.cut && s.traced.includes(q.cut) ? 'Cut' : ''}</small><span>{q.from}</span>
        </button>)}
      </nav>
      {r ? <>
        <article className="letter request" aria-label={`Request at ${r.time}`}>
          <h3 className="address">{r.line}</h3>
          <dl><div><dt>When</dt><dd>{r.time}</dd></div><div><dt>From</dt><dd>{r.from}</dd></div><div><dt>The site answered</dt><dd>{r.answer}</dd></div></dl>
          <p>What was sent, exactly as it travelled:</p>
          <button className="chip file raw" data-raw aria-pressed={glass} onClick={() => { emit('sound', 'blip'); setGlass(true); }}>{r.raw}</button>
          <p className="trace">{glass ? 'Does this ask for more than it should?' : 'Put it under the glass to read it plainly.'}</p>
        </article>
        <aside className={`lens ${glass ? '' : 'empty'}`} aria-label="Glass">
          <h3>Under the glass</h3>
          {glass ? <><dl><div><dt>Field</dt><dd>{r.label}</dd></div><div><dt>In plain letters</dt><dd className="plainly">{r.plain}</dd></div></dl>
            {marked ? <p className="evidence"><b>{flawOf(r.cut!)}</b>{r.why}</p> : cleared || s.done ? <p className="evidence calm"><b>Honest</b>{r.why}</p>
              : <button className="lever cut" onClick={() => act(trace(load(), r.id), 'stamp')}>This cut a thread</button>}</> : <p>Choose the line that was sent.</p>}
        </aside>
      </> : <div className="blank-mail"><p>Nine requests reached the pavilion last night. Three of them cut the web.</p><p>Look at what was sent, where it came from, and what the site gave back.</p></div>}
      <Foot s={s} note={note} idle={`${s.traced.length} of 3 found. An odd request isn’t always a bad one.`} on={r?.cut && !s.traced.includes(r.cut) ? r.cut : null} act={act} again={() => { setOpen(null); setNote(null); }} />
    </section>
  );
}

// --- The practice site ---

function Threads({ s, at, set, step }: { s: WebState; at: ThreadId; set: (t: ThreadId) => void; step: 'proved' | 'mended' }) {
  return <nav className="mails pages-nav" aria-label="Pages">{THREADS.map((t) => {
    const state = s.mended.includes(t.id) ? 'Mended' : s.proved.includes(t.id) ? 'Understood' : s.traced.includes(t.id) ? 'Cut found' : 'Cut somewhere';
    return <button key={t.id} data-thread={t.id} {...(t.id === at ? { 'data-first': true } : {})} aria-current={at === t.id} className={s[step].includes(t.id) ? 'good' : ''} onClick={() => { emit('sound', 'open'); set(t.id); }}><b>{t.name}</b><small>{state}</small><span className="address">{t.path}</span></button>;
  })}</nav>;
}
/** Start on the first page that still needs this step. */
const firstOpen = (s: WebState, step: 'proved' | 'mended'): ThreadId => (THREADS.find((t) => !s[step].includes(t.id) && s[step === 'proved' ? 'traced' : 'proved'].includes(t.id)) ?? THREADS[0]!).id;

function Site() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [at, setAt] = useState<ThreadId>(() => firstOpen(load(), 'proved'));
  const page = THREADS.find((t) => t.id === at)!;
  return (
    <section className="terminal weave" role="dialog" aria-label="The practice site" ref={ref}>
      <Head title="Practice copy: nothing here is real" s={s} />
      <Threads s={s} at={at} set={(t) => { setAt(t); setNote(null); }} step="proved" />
      <div className="browser">
        <p className="bar-line"><i /><i /><i /><span className="address">pavilion.cybermine.example{page.path}</span></p>
        {at === 'desk' ? <Desk key="desk" onRun={(v) => act(book(load(), v))} /> : at === 'board' ? <Board key="board" onRun={(v) => act(pin(load(), v))} /> : <Door key="door" onRun={(n, p) => act(login(load(), n, p))} />}
      </div>
      <Foot s={s} note={note} idle={s.traced.includes(at) ? 'Make it happen here, the way CAVE-IN did. Mistakes on the copy are free.' : 'Find the request that cut this page on the thread reel, then repeat it here.'} on={at} act={act} again={() => setNote(null)} />
    </section>
  );
}

/** Words the player can string together. No typing, so no key is ever lost to the game's own shortcuts. */
function Tiles({ name, tiles, parts, set, limit = 14 }: { name: string; tiles: string[]; parts: string[]; set: (p: string[]) => void; limit?: number }) {
  const tap = (p: string[]) => { emit('sound', 'blip'); set(p); };
  return (
    <div className="tiles" role="group" aria-label={name}>
      {tiles.map((t) => <button key={t} data-tile={t.trim()} disabled={parts.length >= limit} onClick={() => tap([...parts, t])}>{t.trim()}</button>)}
      <button className="undo" disabled={!parts.length} onClick={() => tap(parts.slice(0, -1))}>Undo</button><button className="undo" disabled={!parts.length} onClick={() => tap([])}>Clear</button>
    </div>
  );
}
const Strand = ({ pieces }: { pieces: Piece[] }) => <>{pieces.map((p, i) => <span key={i} className={`strand ${p.as}`}>{p.text}</span>)}</>;
const Key = ({ ignored }: { ignored?: boolean }) => <p className="key-line"><span className="strand words">read as words</span> <span className="strand order">read as an order</span>{ignored && <> <span className="strand ignored">ignored</span></>}</p>;

function Desk({ onRun }: { onRun: (name: string) => void }) {
  const [parts, setParts] = useState<string[]>([]), [sent, setSent] = useState<string | null>(null), name = parts.join(''), got = sent === null ? null : ask(sent), pieces = readName(name);
  const cut = pieces.at(-1)?.as === 'ignored', open = pieces.reduce((n, p) => n + (p.as === 'order' ? [...p.text].filter((c) => c === '\'').length : 0), 0) % 2 === 1;
  return (
    <div className="page">
      <div className="front">
        <h3>Find your booking</h3>
        <p className="field"><span>Your name</span><output data-field>{name || ' '}</output></p>
        <Tiles name="Name" tiles={['Fen', 'Silka', '\'', ' OR ', ' AND ', 'a', '=', ' --']} parts={parts} set={(p) => { setParts(p); setSent(null); }} />
        <button className="lever" disabled={!name} onClick={() => { setSent(name); onRun(name); }}>Find it</button>
        <div className="reply" aria-label="The desk's answer">{!got ? <p>The desk waits for a name.</p> : got.error ? <p className="err">ERROR: {got.error}</p> : got.rows.length ? <ul>{got.rows.map((r) => <li key={r.name}><b>{r.name}</b> {r.seat}</li>)}</ul> : <p>No booking under that name.</p>}</div>
      </div>
      <div className="behind">
        <h3>Behind the counter</h3><p>The desk drops the name into its question and reads the whole line:</p>
        <p className="address line"><span className="strand order">{QUERY[0]}</span><Strand pieces={pieces} /><span className={`strand ${cut ? 'ignored' : 'order'}`}>{QUERY[1]}</span></p>
        <Key ignored />
        <p className="aside">{!name ? 'A name belongs between the two marks.' : cut ? 'Everything after -- is skipped, even the desk’s own last mark.' : open ? 'You closed the first mark. The desk’s last mark now opens a new one.' : 'The marks pair up.'}</p>
      </div>
    </div>
  );
}
function Board({ onRun }: { onRun: (note: string) => void }) {
  const [parts, setParts] = useState<string[]>([]), [sent, setSent] = useState<string | null>(null), note = parts.join(''), heard = sent === null ? null : readNote(sent), rang = !!heard?.does.includes('ringBell()');
  return (
    <div className="page">
      <div className="front">
        <h3>Pin up a note</h3>
        <p className="field"><span>Your note</span><output data-field>{note || ' '}</output></p>
        <Tiles name="Note" tiles={['Hello ', '<3 ', '<b>', '</b>', '<script>', '</script>', 'ringBell()']} parts={parts} limit={9} set={(p) => { setParts(p); setSent(null); }} />
        <button className="lever" disabled={!note} onClick={() => { setSent(note); onRun(note); }}>Pin it up</button>
        <div className="reply" aria-label="What the spider does">{!heard ? <p>The spider waits for a note.</p> : <>{heard.says.trim() && <p>She says: &ldquo;{heard.says.trim()}&rdquo;</p>}{rang ? <p className="rang"><i className="bell" aria-hidden="true" /> She rings the bell.</p> : !heard.says.trim() && <p>She says nothing.</p>}</>}</div>
      </div>
      <div className="behind">
        <h3>What the spider reads</h3><p>The board hands her each note just as it was written:</p>
        <p className="address line">{note ? <Strand pieces={readNote(note).pieces} /> : ' '}</p>
        <Key />
        <p className="aside">She knows one harmless trick: <span className="address">ringBell()</span>. If a stranger can make her ring it, a stranger can make her do anything.</p>
      </div>
    </div>
  );
}
const NAMES = ['admin', 'fen', 'silka', 'guest'], WORDS = ['123456', 'password', 'letmein', 'silk', 'spider', 'pavilion', 'qwerty', 'cybermine'];
function Door({ onRun }: { onRun: (name: string, password: string) => Outcome }) {
  const [name, setName] = useState('admin'), [word, setWord] = useState('123456'), [heard, setHeard] = useState<{ name: string; word: string; said: string }[]>([]);
  const pick = (list: string[], now: string, set: (v: string) => void, label: string) => <div className="tiles" role="group" aria-label={label}><span>{label}</span>{list.map((v) => <button key={v} data-tile={v} aria-pressed={v === now} onClick={() => { emit('sound', 'blip'); set(v); }}>{v}</button>)}</div>;
  return (
    <div className="page">
      <div className="front">
        <h3>Staff door</h3>
        {pick(NAMES, name, setName, 'Name')}{pick(WORDS, word, setWord, 'Password')}
        <button className="lever" onClick={() => { const o = onRun(name, word); if (o.title !== 'Not yet') setHeard((h) => [{ name, word, said: o.title }, ...h].slice(0, 5)); }}>Knock</button>
      </div>
      <div className="behind">
        <h3>What the door has said</h3><p>CAVE-IN&rsquo;s program tried the commonest passwords there are. So can you.</p>
        <ol className="heard">{heard.map((h, i) => <li key={heard.length - i}><span className="address">{h.name} / {h.word}</span> {h.said}</li>)}</ol>
        <p className="aside">Tries so far: {312 + heard.length}. Longest wait between two tries: none.</p>
      </div>
    </div>
  );
}

// --- The loom ---

function Loom() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [at, setAt] = useState<ThreadId>(() => firstOpen(load(), 'mended'));
  const [chosen, setChosen] = useState<string[]>([]), [trials, setTrials] = useState<Trial[] | null>(null), whole = s.mended.includes(at), ready = s.proved.includes(at), many = at === 'door';
  const go = (t: ThreadId) => { setAt(t); setChosen([]); setTrials(null); setNote(null); };
  const shown = whole ? MENDS[at].filter((m) => m.right).map((m) => m.id) : chosen, results = whole ? tryMends(at, shown) : trials;
  const toggle = (id: string) => { emit('sound', 'blip'); setTrials(null); setChosen(many ? (chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id]) : [id]); };
  return (
    <section className="terminal weave" role="dialog" aria-label="The loom" ref={ref}>
      <Head title="The loom: mend, then test" s={s} />
      <Threads s={s} at={at} set={go} step="mended" />
      <div className="mending">
        {ready ? <>
          <p>{whole ? 'This thread is whole.' : many ? 'This thread needs several mends. Choose every one that belongs.' : 'Choose the mend that stops intruders and still lets guests in.'}</p>
          <div className="mends" role="group" aria-label="Mends">{MENDS[at].map((m) => <button key={m.id} data-mend={m.id} role={many ? 'checkbox' : 'radio'} aria-checked={shown.includes(m.id)} disabled={whole} className={s.wrong.includes(`mend:${at}:${m.id}`) ? 'tried' : ''} onClick={() => toggle(m.id)}><b>{m.name}</b><span className="address">{m.code}</span></button>)}</div>
          <button className="lever" disabled={whole || !chosen.length} onClick={() => { setTrials(tryMends(at, chosen)); act(mend(load(), at, chosen), 'stamp'); }}>Send four visitors through</button>
          <table className="trials"><tbody>{(results ?? [null, null, null, null]).map((t, i) => <tr key={i} className={t ? (t.ok ? 'pass' : 'fail') : ''}><th scope="row">{t?.who ?? 'Visitor'}</th><td className={at === 'door' || !t ? '' : 'address'}>{t?.sent ?? '…'}</td><td>{t?.saw ?? ''}</td><td>{t ? (t.ok ? 'Holds' : 'Breaks') : ''}</td></tr>)}</tbody></table>
        </> : <div className="blank-mail"><p>{s.traced.includes(at) ? 'You know which request cut this thread, but not how it worked.' : 'You haven’t found what cut this thread yet.'}</p><p>{s.traced.includes(at) ? 'Make it happen on the booking desk’s practice site, then come back.' : 'Start at the thread reel.'}</p></div>}
      </div>
      <Foot s={s} note={note} idle={allMended(s) ? 'All three threads hold. Now see who is still inside: the pass rack is on the wall.' : 'A mend that turns honest guests away isn’t a mend.'} on={at} act={act} again={() => go('desk')} />
    </section>
  );
}

// --- The pass rack ---

function Passes() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [chosen, setChosen] = useState<string[]>([]), ready = allMended(s);
  const end = () => { const o = act(endPasses(load(), chosen), 'stamp'); if (o.state.done) closeCase('web', result(o.state)); };
  return (
    <section className="terminal weave" role="dialog" aria-label="The pass rack" ref={ref}>
      <Head title="Pass rack: who is signed in" s={s} />
      <div className="mending wide">
        <p>{s.done ? 'CAVE-IN’s two passes have been ended.' : 'A pass lets its holder in without a password until somebody ends it. End every pass that CAVE-IN is holding, and no others.'}</p>
        <div className="mends passes" role="group" aria-label="Passes">{PASSES.map((p, i) => {
          const gone = s.done && p.bad;
          return <button key={p.id} data-pass={p.id} {...(i === 0 ? { 'data-first': true } : {})} role="checkbox" aria-checked={gone || chosen.includes(p.id)} disabled={s.done} className={gone ? 'gone' : ''} onClick={() => { emit('sound', 'blip'); setChosen(chosen.includes(p.id) ? chosen.filter((c) => c !== p.id) : [...chosen, p.id]); }}><b>{p.who}</b><span>Opened <em>{p.opened}</em></span><span>Last used <em>{p.used}</em></span></button>;
        })}</div>
        <button className="lever" disabled={!ready || s.done || !chosen.length} onClick={end}>{ready ? 'End these passes' : 'Mend all three threads first'}</button>
      </div>
      <Foot s={s} note={note} idle={ready ? 'A pass should be used where it was opened.' : 'If you end a pass while the web is cut, they will only come back in.'} on={null} act={act} again={() => { setChosen([]); setNote(null); }} />
    </section>
  );
}
