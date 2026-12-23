import { useEffect, useState } from 'react';
import { ACTIONS, accuse, accuseName, blank, call, contain, lock, ready, restore, result, takeHint, type NetworkState, type Outcome } from '../../challenges/network/case.ts';
import { CALLS, CARD, DOORS, LEASES, LOOKUPS, MACHINES, PORTS, SIZES, WINDOW, banner, clock, filter, machineById, rhythm, type Call, type Filter, type Line, type Packet } from '../../challenges/network/wire.ts';
import { emit } from '../../core/events.ts';
import { closeCase, getState, saveCase } from '../../core/store.ts';
import { useGame, useMenuKeys } from '../hooks.ts';
import { Paper, StatusNote, leave, type Note } from './parts.tsx';

const load = () => restore(getState().cases.network);
const save = (s: NetworkState) => saveCase('network', s);
const capital = (t: string) => t[0]!.toUpperCase() + t.slice(1);

export function NetworkPanel({ panel }: { panel: string }) {
  return panel === 'scope' ? <Scope /> : panel === 'names' ? <NameLog /> : panel === 'box' ? <CallBox /> : panel === 'card' ? <PortCard /> : panel === 'leases' ? <LeaseBoard /> : <Inspect id={panel.replace('machine-', '')} />;
}
function PortCard() {
  const jobs: Record<string, string> = { mast: 'Sends the weather every minute. Has for years.', clock: 'Asks for the right time every five minutes.', printer: 'Prints ferry tickets. Busy when people are.', dish: 'Points where its bookings say.', urn: 'Makes tea. Orders more when it runs low.' };
  return (
    <Paper title="What normal looks like" foot="In biro: if a door answers and it isn't on this card, I want to know about it.">
      <table><thead><tr><th scope="col">Machine</th><th scope="col">Its job</th><th scope="col">Doors that answer</th></tr></thead><tbody>{MACHINES.map((m) => <tr key={m.id}><th scope="row">{capital(m.name)}</th><td>{jobs[m.id]}</td><td className="address">{CARD[m.id]!.join(', ')}</td></tr>)}</tbody></table>
      <p>Outgoing calls: {PORTS.map((p) => `${p.port} ${p.what.toLowerCase()}`).join(', ')}.</p>
    </Paper>
  );
}
function LeaseBoard() {
  return (
    <Paper title="Address leases" foot="An address is lent. A stamp is for life. Every machine in this room has its stamp on the front.">
      <div className="pages">{LEASES.map((l) => <div key={l.from}><h3>{l.from}</h3><table><tbody>{l.rows.map(([address, tag]) => <tr key={address}><th scope="row" className="address">{address}</th><td className="address">{tag}</td></tr>)}</tbody></table></div>)}</div>
    </Paper>
  );
}

function useCase() {
  const s = restore(useGame((g) => g.cases.network)), [note, setNote] = useState<Note | null>(null);
  const act = <O extends Outcome>(o: O, sound: 'stamp' | 'select' = 'select'): O => { save(o.state); setNote(o); emit('sound', !o.ok ? (o.points < 0 ? 'wrong' : 'select') : o.points > 0 ? 'discover' : sound); return o; };
  return { s, note, setNote, act };
}
function Head({ title, s }: { title: string; s: NetworkState }) {
  const known = [s.heard, s.named, s.knocked].filter(Boolean).length;
  return <header><h2>{title}</h2><p><span>Findings <b>{known}/3</b></span><span>Points <b data-score>{result(s).score}</b></span></p><button onClick={leave} aria-label="Step away"><kbd>Esc</kbd> Leave</button></header>;
}
function Foot({ s, note, idle, at, act, again }: { s: NetworkState; note: Note | null; idle: string; at: 'scope' | 'names' | 'box'; act: (o: Outcome) => void; again: () => void }) {
  return <footer><StatusNote note={note} idle={s.done ? 'Case closed. Your best result is kept.' : idle} />{s.done ? <button onClick={() => { save(blank()); again(); }}>Work the case again</button> : <button onClick={() => act(takeHint(load(), at))}>Ask Patch <small>-5</small></button>}</footer>;
}
/** A row of settings, one of which is always chosen. */
function Choice<T extends string | number | null>({ name, value, options, set, first }: { name: string; value: T; options: [T, string][]; set: (v: T) => void; first?: boolean }) {
  return <div className="group" role="group" aria-label={name}><span>{name}</span><div className="choices">{options.map(([v, label], i) => <button key={String(v)} {...(first && i === 0 ? { 'data-first': true } : {})} data-set={`${name}:${v ?? 'any'}`} aria-pressed={v === value} onClick={() => { emit('sound', 'blip'); set(v); }}>{label}</button>)}</div></div>;
}

// --- The scope ---

const PLOT = { w: 640, h: 240, left: 46, right: 10, top: 12, bottom: 24 };
const across = (at: number) => PLOT.left + (at / WINDOW) * (PLOT.w - PLOT.left - PLOT.right);
/** Sizes run from tens of bytes to tens of thousands, so each step up the screen is ten times bigger. */
const up = (size: number) => PLOT.h - PLOT.bottom - ((Math.log10(size) - 1.6) / 3) * (PLOT.h - PLOT.top - PLOT.bottom);
function Plot({ shown }: { shown: Call[] }) {
  const on = new Set(shown);
  return (
    <svg className="trace-plot" viewBox={`0 0 ${PLOT.w} ${PLOT.h}`} preserveAspectRatio="none" role="img" aria-label={`${shown.length} calls between 02:30 and 03:30`}>
      {[0, 10, 20, 30, 40, 50, 60].map((m) => <g key={m}><line x1={across(m * 60)} x2={across(m * 60)} y1={PLOT.top} y2={PLOT.h - PLOT.bottom} /><text x={Math.min(across(m * 60), PLOT.w - 20)} y={PLOT.h - 7} textAnchor="middle">{clock(m * 60)}</text></g>)}
      {[100, 1000, 10000].map((b) => <g key={b}><line x1={PLOT.left} x2={PLOT.w - PLOT.right} y1={up(b)} y2={up(b)} /><text x={PLOT.left - 5} y={up(b) + 4} textAnchor="end">{b.toLocaleString('en-GB')}</text></g>)}
      <line className="cut-line" x1={across(17 * 60)} x2={across(17 * 60)} y1={PLOT.top} y2={PLOT.h - PLOT.bottom} /><text className="cut-label" x={across(17 * 60) + 4} y={PLOT.top + 10}>02:47 breach</text>
      {CALLS.map((c, i) => (on.has(c) ? null : <rect key={i} className="dim" x={across(c.at) - 1} y={up(c.size) - 1} width={2} height={2} />))}
      {shown.map((c, i) => <rect key={`s${i}`} className="dot" x={across(c.at) - 2.5} y={up(c.size) - 2.5} width={5} height={5} />)}
    </svg>
  );
}
function Scope() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [f, setF] = useState<Filter>({ from: null, port: null, size: null }), shown = filter(f), r = rhythm(shown);
  const set = (part: Partial<Filter>) => { setF({ ...f, ...part }); setNote(null); }, few = (v: (string | number)[]) => (v.length > 3 ? `${v.length} different` : v.join(', ') || 'none');
  return (
    <section className="terminal wire" role="dialog" aria-label="The traffic scope" ref={ref}>
      <Head title="Traffic scope: 02:30 to 03:30" s={s} />
      <div className="dials">
        <Choice first name="Calls from" value={f.from} options={[[null, 'Anyone'], ...MACHINES.map((m): [string, string] => [m.address, m.address]).sort((a, b) => Number(a[0].split('.')[3]) - Number(b[0].split('.')[3]))]} set={(from) => set({ from })} />
        <Choice name="Door" value={f.port} options={[[null, 'Any'], ...PORTS.map((p): [number, string] => [p.port, String(p.port)])]} set={(port) => set({ port })} />
        <Choice name="Size in bytes" value={f.size} options={[[null, 'Any'], ...SIZES.map((x): [typeof x.id, string] => [x.id, x.name])]} set={(size) => set({ size })} />
        <button className="lever" disabled={s.heard} onClick={() => act(lock(load(), f), 'stamp')}>{s.heard ? 'Heartbeat locked' : 'This is the heartbeat'}</button>
      </div>
      <div className="screen">
        <Plot shown={shown} />
        <dl className="readout">
          <div><dt>Calls</dt><dd data-calls>{r.calls}</dd></div><div><dt>Shortest gap</dt><dd>{r.calls > 1 ? `${r.shortest}s` : '-'}</dd></div><div><dt>Longest gap</dt><dd>{r.calls > 1 ? `${r.longest}s` : '-'}</dd></div><div><dt>First call</dt><dd>{shown[0] ? clock(shown[0].at) : '-'}</dd></div>
          <div className="wide"><dt>Going to</dt><dd className="address">{few(r.to)}</dd></div><div className="wide"><dt>Sizes</dt><dd>{few(r.sizes)}</dd></div>
        </dl>
      </div>
      <Foot s={s} note={note} idle={s.heard ? 'Locked: 10.4.0.23, door 443, 312 bytes, every 60 seconds from 02:51.' : 'Each light is one call. Turn the dials until only one steady thing is left.'} at="scope" act={act} again={() => { setF({ from: null, port: null, size: null }); setNote(null); }} />
    </section>
  );
}

// --- The name log ---

function NameLog() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [pick, setPick] = useState<string | null>(null);
  return (
    <section className="terminal wire" role="dialog" aria-label="The name log" ref={ref}>
      <Head title="Name log: who asked for whom" s={s} />
      <div className="log">
        <p>Machines remember names, but calls need addresses. DNS is the directory that turns one into the other, and it writes down every question.</p>
        <div><p className="log-head"><span>Time</span><span>Asked by</span><span>Name</span><span>Answer</span><span>Name first seen</span></p>
          <ul>{LOOKUPS.map((l, i) => <li key={l.id}><button {...(i === 0 ? { 'data-first': true } : {})} data-lookup={l.id} className={`log-row ${s.named && l.bad ? 'hit' : s.wrong.includes(`name:${l.id}`) ? 'no' : ''}`} aria-pressed={pick === l.id} onClick={() => { emit('sound', 'blip'); setPick(l.id); setNote(null); }}><span>{l.time}</span><span className="address">{l.from}</span><span className="address">{l.name}</span><span className="address">{l.answer}</span><span>{l.first}</span></button></li>)}</ul></div>
        <button className="lever" disabled={s.named || !pick} onClick={() => act(accuseName(load(), pick!), 'stamp')}>{s.named ? 'Name found: line9.quiet-harbour.example' : 'The heartbeat calls this name'}</button>
      </div>
      <Foot s={s} note={note} idle={s.heard ? `The heartbeat went to ${rhythm(filter({ from: '10.4.0.23', port: 443, size: 'small' })).to.join(' and ')}.` : 'Find the heartbeat on the scope first, and note where it goes.'} at="names" act={act} again={() => { setPick(null); setNote(null); }} />
    </section>
  );
}

// --- The call box ---

const MEANS: Record<Packet, string> = { SYN: 'Can you hear me?', ACK: 'Yes, I hear you', FIN: 'Goodbye' };
function CallBox() {
  const { s, note, setNote, act } = useCase(), ref = useMenuKeys<HTMLElement>(), [machine, setMachine] = useState(MACHINES[0]!.id), [port, setPort] = useState(DOORS[0]!.port);
  const [line, setLine] = useState<Line>('idle'), [steps, setSteps] = useState<{ way: 'out' | 'in'; text: string }[]>([]);
  const reset = () => { setLine('idle'); setSteps([]); setNote(null); };
  const send = (p: Packet) => {
    const o = act(call(load(), line, p, machine, port));
    setLine(o.line);
    // A new greeting starts a new page.
    setSteps((was) => [...(p === 'SYN' && line !== 'open' ? [] : was), { way: 'out' as const, text: p }, ...(o.reply ? [{ way: 'in' as const, text: o.reply }] : [])].slice(-6));
  };
  return (
    <section className="terminal wire" role="dialog" aria-label="The call box" ref={ref}>
      <Head title="Call box: knock on a door" s={s} />
      <div className="dials">
        <Choice first name="Machine" value={machine} options={MACHINES.map((m) => [m.id, capital(m.name)])} set={(m) => { setMachine(m); reset(); }} />
        <Choice name="Door" value={port} options={DOORS.map((d) => [d.port, `${d.port} ${d.name}`])} set={(p) => { setPort(p); reset(); }} />
      </div>
      <div className="screen">
        <div className="ladder" aria-live="polite"><b>You</b><span /><b>{capital(machineById(machine).name)}, door {port}</b><ol>{steps.map((x, i) => <li key={`${i}${x.text}`} className={`${x.way} ${x.text === 'RST' ? 'rst' : ''}`}><span>{x.text}</span></li>)}</ol></div>
        <p className="machine-says address">{line === 'open' ? banner(machine, port) : line === 'half' ? 'Waiting for you to answer...' : 'The line is closed.'}</p>
        <div className="packets">{(['SYN', 'ACK', 'FIN'] as const).map((p) => <button key={p} className="lever" data-packet={p} onClick={() => send(p)}>{p}<small>{MEANS[p]}</small></button>)}</div>
      </div>
      <Foot s={s} note={note} idle={s.knocked ? 'They came in through door 23 on the tea urn, at 02:49.' : 'Every proper conversation opens in three steps. Say hello, then listen.'} at="box" act={act} again={reset} />
    </section>
  );
}

// --- Standing in front of a machine ---

const LOOKS: Record<string, string> = {
  mast: 'Two red cups spin on top. The needle draws the wind, a little wave at a time.', clock: 'Every other clock on the island asks this one. It asks somebody better.',
  printer: 'Half a ticket hangs out of it. FERRY, ONE WAY. It sulked for a minute when the lights flickered.', dish: 'A dial, a small brass dish, and a list of bookings. The latest one is in Silka\u2019s name.',
  urn: 'Polished brass, a cheerful little screen, and a network cable at the back. Why does an urn need a network cable? \u201cSo it can order tea,\u201d says Patch.',
};
function Inspect({ id }: { id: string }) {
  const m = machineById(id), s = restore(useGame((g) => g.cases.network)), ref = useMenuKeys<HTMLElement>(), [note, setNote] = useState<Note | null>(null), caught = s.caught && id === 'urn';
  const act = (o: Outcome) => { save(o.state); setNote(o); emit('sound', o.points > 0 ? 'discover' : o.points < 0 ? 'wrong' : 'select'); if (o.state.done && !s.done) closeCase('network', result(o.state)); };
  // The button just pressed may be gone. Keep the keyboard on this machine.
  useEffect(() => { if (note && !ref.current?.contains(document.activeElement)) ref.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }, [note, ref]);
  return (
    <section className="paper panel inspect" role="dialog" aria-label={capital(m.name)} ref={ref}>
      <h2>{capital(m.name)}</h2>
      <p>{s.done && id === 'urn' ? 'Still warm, still humming, and talking to nobody. Its cable hangs loose. A label in Patch\u2019s writing says DO NOT SWITCH OFF.' : LOOKS[id]}</p>
      <p>Stamped on the front: <span className="stamp">{m.tag}</span></p>
      {note && <p className={`verdict ${note.ok ? 'ok' : ''}`} role="status">{note.title}{note.points ? ` (${note.points > 0 ? '+' : ''}${note.points})` : ''}. {note.text}</p>}
      <div className="options">
        {caught && !s.done ? ACTIONS.map((a) => <button key={a.id} className="row" data-act={a.id} disabled={s.wrong.includes(`act:${a.id}`)} onClick={() => act(contain(load(), a.id))}>{a.name}</button>)
          : !s.caught && <button className="row" data-accuse onClick={() => act(accuse(load(), id))}>{ready(s) ? 'This is the machine that calls' : 'Accuse this machine'}</button>}
        <button className="row" onClick={leave}>Step back</button>
      </div>
    </section>
  );
}
