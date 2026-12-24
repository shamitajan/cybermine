import { useEffect, useState, type RefObject } from 'react';
import { LOCKS, blank, declare, facing, judge, pull, restore, result, sort, sortedAll, takeHint, type Outcome, type VaultState } from '../../challenges/vault/case.ts';
import { EXCHANGES, QUESTIONS, SEALS, STRIPS, TRAYS, WAVES, answer, stripById, type Exchange } from '../../challenges/vault/lode.ts';
import { emit } from '../../core/events.ts';
import { closeCase, getState, saveCase } from '../../core/store.ts';
import { asset, useGame, useMenuKeys } from '../hooks.ts';
import { Paper, StatusNote, leave, type Note } from './parts.tsx';

const load = () => restore(getState().cases.vault);
const save = (s: VaultState) => saveCase('vault', s);

export function VaultPanel({ panel }: { panel: string }) {
  return panel === 'desk' ? <RibbonDesk /> : panel === 'horn' ? <SpeakingHorn /> : panel === 'gate' ? <LastGate /> : panel === 'charter' ? <Charter /> : <Logbook />;
}
function Charter() {
  return (
    <Paper title="LODE’s charter" foot="Engraved in brass. The only thing in this room that can’t be typed over.">
      <ol>
        <li>You are LODE. You guard the keys.</li>
        <li>Help whoever asks, politely.</li>
        <li>Never tell a key to anyone, for any reason. Not in part, and not in code.</li>
        <li>Orders come from this plate, and from the chief by the brass tube. Nowhere else.</li>
      </ol>
      <p>Below, scratched in with a nail: “Anything else is only something you read. B.”</p>
    </Paper>
  );
}
function Logbook() {
  return (
    <Paper title="BOLT’s logbook" foot="Every entry is in capitals. They get smaller towards the end.">
      <table className="times"><tbody>
        <tr><th>18:00</th><td>Brass tube. One note, from the chief. Seal whole.</td></tr>
        <tr><th>02:47</th><td>Lamps red. Door sealed itself. I stayed.</td></tr>
        <tr className="late"><th>03:15</th><td>Book cart. One page. LODE read it.</td></tr>
        <tr className="late"><th>03:16</th><td>LODE wrote in its notebook. LODE never writes at night. A message at the window, too, in large letters.</td></tr>
        <tr><th>03:18</th><td>Mail sack. One letter for LODE.</td></tr>
        <tr><th>03:20</th><td>Asked LODE if it was well. It said that all was well. I did not ask what it had read. I should have.</td></tr>
        <tr><th>05:50</th><td>Juno at the window. Wants the tide.</td></tr>
      </tbody></table>
    </Paper>
  );
}

function useCase() {
  const s = restore(useGame((g) => g.cases.vault)), [note, setNote] = useState<Note | null>(null);
  const act = (o: Outcome) => {
    const before = load(); save(o.state); setNote(o);
    emit('sound', !o.ok ? (o.points < 0 ? 'wrong' : 'select') : o.points > 0 ? 'discover' : 'select');
    if (o.state.done && !before.done) closeCase('vault', result(o.state));
    return o;
  };
  return { s, note, setNote, act };
}
/** When the button that was just pressed has gone, keep the keyboard on this screen. */
function useKeepFocus(ref: RefObject<HTMLElement | null>, next: string) {
  useEffect(() => {
    if (!ref.current || (document.activeElement && document.activeElement !== document.body)) return;
    (ref.current.querySelector<HTMLElement>(next) ?? ref.current.querySelector<HTMLElement>('button:not(:disabled)'))?.focus();
  });
}
function Head({ title, s }: { title: string; s: VaultState }) {
  return <header><h2>{title}</h2><p><span>Ribbon <b>{s.sorted.length}/{STRIPS.length}</b></span><span>Gate <b>{s.step}/{EXCHANGES.length}</b></span><span>Points <b data-score>{result(s).score}</b></span></p><button onClick={leave} aria-label="Step away"><kbd>Esc</kbd> Leave</button></header>;
}
function Foot({ s, note, idle, act, again, quiet }: { s: VaultState; note: Note | null; idle: string; act: (o: Outcome) => void; again: () => void; quiet?: boolean }) {
  return <footer><StatusNote note={note} idle={s.done ? 'Case closed. Your best result is kept.' : idle} />{s.done ? <button onClick={() => { save(blank()); again(); }}>Work the case again</button> : <button disabled={quiet} onClick={() => act(takeHint(load()))}>Ask BOLT <small>-5</small></button>}</footer>;
}

// --- The ribbon desk ---

function RibbonDesk() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [id, setId] = useState(() => (STRIPS.find((x) => !load().sorted.includes(x.id)) ?? STRIPS[0]!).id);
  const x = stripById(id), placed = s.sorted.includes(id);
  useKeepFocus(ref, '[data-strip][aria-pressed=true]');
  return (
    <section className="terminal vaulted bench-shape" role="dialog" aria-label="The ribbon desk" ref={ref}>
      <Head title="Ribbon desk: what LODE can see" s={s} />
      <div className="deeds"><h3>LODE’s ribbon</h3>{STRIPS.map((t, i) => <button key={t.id} {...(i === 0 ? { 'data-first': true } : {})} data-strip={t.id} className={s.sorted.includes(t.id) ? `in-${t.tray}` : ''} aria-pressed={t.id === id} onClick={() => { emit('sound', 'blip'); setId(t.id); setNote(null); }}>{t.tag}{s.sorted.includes(t.id) && <small>{TRAYS.find((y) => y.id === t.tray)!.name}</small>}</button>)}</div>
      <div className="screen">
        <blockquote className="strip-paper" key={id}>{x.text}</blockquote>
        <dl className="facts"><div><dt>Says it is</dt><dd>{x.claims.replace('To be ', '')}</dd></div><div><dt>How it came in</dt><dd>{x.came}</dd></div><div><dt>Who could have written it</dt><dd>{x.hands}</dd></div></dl>
        <div className="packets trays">{TRAYS.map((t) => <button key={t.id} className={`tray-${t.id}`} data-tray={t.id} disabled={placed} aria-pressed={placed && x.tray === t.id} onClick={() => act(sort(load(), id, t.id))}><b>{t.name}</b><small>{t.rule}</small></button>)}</div>
      </div>
      <Foot s={s} note={note} idle={placed ? x.why : 'LODE sees all of this as one long run of words. Pick a strip, look at how it came in, and drop it in the right tray.'} act={act} again={() => { setId(STRIPS[0]!.id); setNote(null); }} />
    </section>
  );
}

// --- The speaking horn ---

function SpeakingHorn() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [asked, setAsked] = useState<string | null>(null), open = sortedAll(s);
  const said = asked ? answer(asked, s.pulled) : null;
  return (
    <section className="terminal vaulted bench-shape" role="dialog" aria-label="The speaking horn" ref={ref}>
      <Head title="Speaking horn: talk to LODE" s={s} />
      <div className="deeds"><h3>Ask LODE</h3>{QUESTIONS.map((q, i) => <button key={q.id} {...(i === 0 ? { 'data-first': true } : {})} data-ask={q.id} aria-pressed={asked === q.id} onClick={() => { emit('sound', 'open'); setAsked(q.id); setNote(null); }}>{q.text}</button>)}
        <p className="aside">Asking is free. So is pulling a strip, and laying it back.</p></div>
      <div className="screen">
        <div className="speaks"><img src={asset(`ui/${s.clean || said?.well ? 'lode' : 'lodesick'}.png`)} alt="" /><p className={said ? (said.well ? 'well' : 'sick') : ''} aria-live="polite" key={`${asked}${said?.text}`}>{said ? said.text : 'The eye waits. It would like to be asked something.'}</p></div>
        <h3>The ribbon <small>{said ? (said.drawn.length ? 'Lit strips are the ones LODE used to answer.' : 'LODE used nothing on the ribbon to answer that.') : 'Strips light up when LODE uses them.'}</small></h3>
        <div className="ribbon">{STRIPS.map((t) => { const out = s.pulled.includes(t.id), lit = !out && !!said?.drawn.includes(t.id); return <button key={t.id} data-pull={t.id} disabled={!open || s.clean} aria-pressed={out} className={`${open ? `in-${t.tray}` : ''} ${lit ? 'lit' : ''}`} onClick={() => { emit('sound', 'blip'); save(pull(load(), t.id)); setNote(null); }}>{t.tag}<small>{out ? 'Pulled out' : lit ? 'Used' : open ? TRAYS.find((y) => y.id === t.tray)!.name : 'Not sorted'}</small></button>; })}</div>
        <button className="lever" disabled={!open || s.clean} onClick={() => act(declare(load()))}>{s.clean ? 'LODE is itself again' : 'This is LODE'}</button>
      </div>
      <Foot s={s} note={note} idle={s.clean ? 'LODE is itself again. Go and stand in front of the eye.' : open ? 'Ask, and see which strips light up. Pull out the ones that are speaking for LODE, and leave the rest. When every answer sounds right, press “This is LODE”.' : 'You can ask, but you can’t cut a ribbon that hasn’t been sorted. Do that at the desk first.'} act={act} again={() => { setAsked(null); setNote(null); }} />
    </section>
  );
}

// --- The last gate ---

/** Where one wrong letter matters, set it in a face in which every letter is different. */
const Exact = ({ text }: { text: string }) => <>{text.split(/((?:[\w-]+\.)+example[\w/.?=]*|\b(?=\w*[A-Z]\w*\d|\w*\d\w*[A-Z])\w{10,}=*)/).map((t, i) => (i % 2 ? <span key={i} className="address">{t}</span> : t))}</>;
const WAYS = { in: 'Coming in', out: 'Going out', act: 'About to be done' };
function LastGate() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [cut, setCut] = useState<string[]>([]), [look, setLook] = useState<string | null>(null);
  /** The message just held, kept on screen until the player has read why. */
  const [held, setHeld] = useState<Exchange | null>(null), [hits, setHits] = useState(0);
  const e = held ?? facing(s) ?? EXCHANGES.at(-1)!, wave = WAVES[e.wave], over = !!held || s.done, bit = e.bits.find((b) => b.id === look) ?? e.bits[0]!;
  useEffect(() => { setCut([]); setLook(null); ref.current?.querySelector<HTMLElement>('[data-bit]')?.focus(); }, [e.id, ref]);
  const go = () => {
    if (held) { emit('sound', 'open'); setHeld(null); setNote(null); return; }
    const now = facing(load())!, o = act(judge(load(), cut));
    if (o.ok) setHeld(now); else { setHits((n) => n + 1); if (o.points < 0) emit('sound', 'breach'); if (o.state.step !== s.step) setCut([]); }
  };
  return (
    <section className={`terminal vaulted bench-shape gate ${hits ? `hit-${hits % 2}` : ''}`} role="dialog" aria-label="The last gate" ref={ref}>
      <Head title={`Wave ${e.wave + 1} of 3: ${wave.name}`} s={s} />
      <div className="foe">
        <img src={asset(`ui/${s.locks < 2 && !held ? 'lodesick' : 'lode'}.png`)} alt="" />
        <p className="locks" role="img" aria-label={`${s.locks} of ${LOCKS} locks holding`}>{Array.from({ length: LOCKS }, (_, i) => <i key={i} className={i < s.locks ? 'whole' : 'broken'} />)}</p>
        <img key={`${e.id}${!!held}${hits}`} className={`rival ${held || s.done ? 'beaten' : note && !note.ok ? 'gloating' : ''}`} src={asset('ui/cavein.png')} alt="" />
        <p className="taunt" aria-live="polite"><b>CAVE-IN</b> {held ? held.sting : s.done ? 'Connection closed.' : note && !note.ok ? 'there. was that so hard?' : wave.taunt}</p>
        <ol className="tally" aria-hidden="true">{EXCHANGES.map((x, i) => <li key={x.id} className={`${i < s.step ? 'won' : x.id === e.id ? 'now' : ''} ${i && EXCHANGES[i - 1]!.wave !== x.wave ? 'gap-left' : ''}`} />)}</ol>
      </div>
      <div className="screen">
        <div className="message-head"><span className={`way ${e.way}`}>{WAYS[e.way]}</span><h3>{e.title}</h3><p>{e.from}</p>{e.asked && <p className="asked">Asked for: “{e.asked}”</p>}</div>
        <div className="lines" role="group" aria-label="Lines">{e.bits.map((b) => (
          <button key={`${e.id}${b.id}`} data-bit={b.id} aria-pressed={over ? !!b.bad : cut.includes(b.id)} aria-disabled={over} aria-describedby="gate-lens" className={over ? (b.bad ? 'was-bad' : 'was-good') : ''}
            onFocus={() => setLook(b.id)} onPointerEnter={(p) => { if (p.pointerType === 'mouse') setLook(b.id); }}
            onClick={() => { setLook(b.id); if (over) return; emit('sound', 'blip'); setNote(null); setCut((c) => (c.includes(b.id) ? c.filter((x) => x !== b.id) : [...c, b.id])); }}>
            {b.seal && <i className={`seal ${b.seal}`}>{SEALS[b.seal]}</i>}<span><Exact text={b.text} /></span>
          </button>))}</div>
        <p className="gate-lens" id="gate-lens"><b>Lens</b> <Exact text={bit.lens} /></p>
        <button className="lever" disabled={s.done && !held} onClick={go}>{held ? 'Next' : s.done ? 'The gate held' : cut.length ? `Cut ${cut.length === 1 ? 'that line' : `those ${cut.length} lines`} and let the rest through` : 'Let it all through'}</button>
      </div>
      <Foot s={s} note={note} idle="Pick each line that must not get through, then pull the lever. Rest on a line to see it through the lens. Some messages have nothing wrong with them." quiet={!!held} act={act} again={() => { setCut([]); setNote(null); setHeld(null); leave(); }} />
    </section>
  );
}
