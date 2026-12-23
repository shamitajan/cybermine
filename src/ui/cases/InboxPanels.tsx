import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EVIDENCE, allSorted, blank, canReport, examine, file, listing, name, restore, result, sort, stamp, takeHint, type InboxState, type Outcome } from '../../challenges/inbox/case.ts';
import { ACTIONS, DIRECTORY, DOOR_LOG, MAILS, NOTICE, REASONS, mailById, type Mail, type Part, type Reason } from '../../challenges/inbox/mail.ts';
import { emit } from '../../core/events.ts';
import { rankOf } from '../../core/score.ts';
import { closeCase, getState, saveCase, setState } from '../../core/store.ts';
import { useGame, useMenuKeys } from '../hooks.ts';

const leave = () => setState({ panel: null });
const save = (s: InboxState) => saveCase('inbox', s);
const load = () => restore(getState().cases.inbox);

export function InboxPanel({ panel }: { panel: string }) {
  if (panel === 'terminal') return <Terminal />;
  if (panel === 'directory') return <Paper title="Staff directory" foot="The terminal's lens now compares every sender with this list."><table><tbody>{DIRECTORY.map(([who, at]) => <tr key={at}><th scope="row">{who}</th><td className="address">{at}</td></tr>)}</tbody></table></Paper>;
  if (panel === 'logbook') return <Paper title="Door log: the Inbox" foot="Something went out at 02:44. Three minutes later it was used."><table><tbody>{DOOR_LOG.map(([at, what]) => <tr key={at}><th scope="row">{at}</th><td>{what}</td></tr>)}</tbody></table></Paper>;
  return <Paper title={NOTICE.title} foot="Pinned underneath: a drawing of a penguin, signed Dot."><ol>{NOTICE.steps.map((s) => <li key={s}>{s}</li>)}</ol></Paper>;
}
function Paper({ title, foot, children }: { title: string; foot: string; children: ReactNode }) {
  const ref = useMenuKeys<HTMLElement>();
  return <section className="paper panel" role="dialog" aria-label={title} ref={ref}><h2>{title}</h2>{children}<p className="foot">{foot}</p><button className="row" onClick={leave}>Step back</button></section>;
}

/** What the player has just been told, shown along the bottom of the screen. */
type Note = Pick<Outcome, 'ok' | 'title' | 'text' | 'points'>;

function Terminal() {
  const saved = useGame((g) => g.cases.inbox), s = restore(saved), ref = useMenuKeys<HTMLElement>();
  const [open, setOpen] = useState<string | null>(null), [part, setPart] = useState<string | null>(null), [report, setReport] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const mail = open ? mailById(open) : null, score = result(s);

  const act = (o: Outcome, sound: 'stamp' | 'select' = 'select') => { save(o.state); setNote(o); emit('sound', o.ok ? sound : 'wrong'); return o; };
  const show = (id: string) => { emit('sound', 'open'); setOpen(id); setPart(null); setReport(false); setNote(null); };
  const inspect = (p: Part) => { emit('sound', 'blip'); save(examine(load(), open!, p.id)); setPart(p.id); setNote(null); };

  return (
    <section className="terminal" role="dialog" aria-label="Mail terminal" ref={ref}>
      <header>
        <h2>CYBERMINE MAIL <small>pip@cybermine.example</small></h2>
        <p><span>Evidence <b>{s.stamps.length}</b></span><span>Sorted <b>{s.sorted.length}/{MAILS.length}</b></span><span>Points <b data-score>{score.score}</b></span></p>
        <button onClick={leave} aria-label="Leave the terminal"><kbd>Esc</kbd> Leave</button>
      </header>
      <nav className="mails" aria-label="Messages">
        {MAILS.map((m, i) => {
          const sorted = s.sorted.includes(m.id);
          return <button key={m.id} data-mail={m.id} {...(i === 0 ? { 'data-first': true } : {})} className={sorted ? (m.bad ? 'bad' : 'good') : ''} aria-current={open === m.id && !report} onClick={() => show(m.id)}>
            <b>{m.parts[0]!.text}</b><span>{m.subject}</span><small>{sorted ? (m.bad ? 'Quarantined' : 'Delivered') : m.time}</small>
          </button>;
        })}
        <button className="to-report" disabled={!allSorted(s)} aria-current={report} onClick={() => { emit('sound', 'open'); setReport(true); setNote(null); }}><b>Incident report</b><span>{s.done ? 'Filed' : allSorted(s) ? 'Ready to write' : 'Sort every message first'}</span></button>
      </nav>
      {report ? <Report s={s} act={act} /> : mail ? <>
        <Letter mail={mail} s={s} part={part} onInspect={inspect} onSort={(v) => act(sort(load(), mail.id, v), 'stamp')} />
        <Lens key={`${mail.id}/${part}`} mail={mail} part={mail.parts.find((p) => p.id === part) ?? null} s={s} onStamp={(r) => act(stamp(load(), mail.id, part!, r), 'stamp')} />
      </> : <div className="blank-mail"><p>{s.done ? 'Every message has been dealt with. Open one to look at the evidence again.' : 'Seven messages reached Pip. At least one of them is a trap.'}</p><p>Open a message on the left. Put anything underlined under the lens before you decide what it is.</p></div>}
      <footer>
        <div className={`note ${note ? (note.ok ? 'ok' : 'no') : ''}`} role="status" key={note ? note.title + note.text : 'none'}>
          {note ? <><b>{note.title}{note.points !== 0 && <i>{note.points > 0 ? `+${note.points}` : note.points}</i>}</b> {note.text}</>
            : s.done ? 'Case closed. Your best result is kept.' : s.read.includes('directory') ? 'Look at what a thing is, not at what it says it is.' : 'Pip keeps everyone\u2019s real address in the green cabinet.'}
        </div>
        {s.done
          ? <button onClick={() => { save(blank()); setOpen(null); setPart(null); setReport(false); setNote(null); }}>Work the case again</button>
          : <button onClick={() => act(takeHint(load(), report ? null : open))}>Ask Pip <small>-5</small></button>}
      </footer>
    </section>
  );
}

const KIND = { sender: 'Sender', link: 'Link', file: 'Attachment', phrase: 'Wording' };

function Letter({ mail, s, part, onInspect, onSort }: { mail: Mail; s: InboxState; part: string | null; onInspect: (p: Part) => void; onSort: (v: 'deliver' | 'quarantine') => void }) {
  const sorted = s.sorted.includes(mail.id), top = useRef<HTMLElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [mail.id]);
  const chip = (id: string) => {
    const p = mail.parts.find((e) => e.id === id)!, key = `${mail.id}/${id}`;
    return <button key={id} data-part={id} className={`chip ${p.kind} ${s.seen.includes(key) ? 'seen' : ''} ${s.stamps.includes(key) ? 'stamped' : ''}`} aria-pressed={part === id} onClick={() => onInspect(p)}>{p.text}</button>;
  };
  const attached = mail.parts.find((p) => p.kind === 'file');
  return (
    <article className="letter" ref={top} aria-label={mail.subject}>
      <h3>{mail.subject}</h3>
      <p className="from"><span>From</span> {chip('sender')} <time>{mail.time}</time></p>
      <div className="text">{mail.body.map((line) => <p key={line}>{line.split(/(\{\w+\})/).map((bit) => (bit.startsWith('{') ? chip(bit.slice(1, -1)) : bit))}</p>)}</div>
      {attached && <p className="attached"><span>Attached</span> {chip(attached.id)}</p>}
      <p className="trace"><span>Mail room record</span> {mail.trace}</p>
      {sorted ? <p className={`outcome ${mail.bad ? 'bad' : 'good'}`}><b>{mail.bad ? 'Quarantined' : 'Delivered'}</b></p>
        : <div className="sort"><button onClick={() => onSort('deliver')}>Deliver</button><button onClick={() => onSort('quarantine')}>Quarantine</button></div>}
    </article>
  );
}

function Lens({ mail, part, s, onStamp }: { mail: Mail; part: Part | null; s: InboxState; onStamp: (r: Reason) => void }) {
  if (!part) return <aside className="lens empty" aria-label="Lens"><h3>Lens</h3><p>Choose something underlined in the message.</p><p>{mail.parts.filter((p) => s.seen.includes(`${mail.id}/${p.id}`)).length} of {mail.parts.length} examined.</p></aside>;
  const key = `${mail.id}/${part.id}`, stamped = s.stamps.includes(key), over = s.sorted.includes(mail.id), address = part.facts.find(([k]) => k === 'Real address')?.[1];
  const tried = (r: Reason) => s.wrong.includes(`stamp:${key}:${r}`);
  return (
    <aside className="lens" aria-label="Lens">
      <h3>Lens: {KIND[part.kind].toLowerCase()}</h3>
      <dl>
        {part.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        {address && <div><dt>Staff directory</dt><dd>{s.read.includes('directory') ? listing(address) : 'Not read yet. Try the green cabinet.'}</dd></div>}
      </dl>
      {stamped ? <p className="evidence"><b>{REASONS.find((r) => r.id === part.reason)!.name}</b>{part.why}</p>
        : over ? <p className="evidence calm">{part.reason ? <><b>Missed</b>{REASONS.find((r) => r.id === part.reason)!.name}. </> : null}{part.why}</p>
        : <div className="stamps" role="group" aria-label="Stamp as evidence"><p>Stamp it, if the facts prove it:</p>{REASONS.map((r) => <button key={r.id} data-stamp={r.id} title={r.about} disabled={tried(r.id)} onClick={() => onStamp(r.id)}>{r.name}</button>)}</div>}
    </aside>
  );
}

function Report({ s, act }: { s: InboxState; act: (o: Outcome) => Outcome }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => { emit('sound', 'blip'); setChosen((c) => (c.includes(id) ? c.filter((e) => e !== id) : [...c, id])); };
  const send = () => { const o = act(file(load(), chosen)); if (o.ok) closeCase('inbox', result(o.state)); };
  const traps = MAILS.filter((m) => m.bad);
  if (s.done) { const r = result(s); return <article className="report" aria-label="Incident report"><h3>Report filed</h3><p>You found {s.stamps.length} of {EVIDENCE.length} pieces of evidence, for {r.score} of {r.max} points. {rankOf(r)}.</p><p>Open any message to see what was in it, and what you missed.</p></article>; }
  if (!canReport(s)) return <article className="report" aria-label="Incident report"><h3>Not enough to go on</h3><p>You know which messages are traps. You don&rsquo;t know when the gate was opened. The door log is on the stand by the wall.</p></article>;
  return (
    <article className="report" aria-label="Incident report">
      <h3>1. Which message opened the gate?</h3>
      <div className="suspects">{traps.map((m) => <button key={m.id} data-suspect={m.id} disabled={s.named || s.wrong.includes(`report:${m.id}`)} className={s.named && m.id === 'gate' ? 'on' : ''} onClick={() => act(name(load(), m.id))}><b>{m.subject}</b><small>Arrived {m.time}. {m.trace}</small></button>)}</div>
      <p className="log">Door log: code sent out in a reply at 02:44, used at the gate at 02:47.</p>
      {s.named && <>
        <h3>2. What do you do about it?</h3>
        <div className="actions">{ACTIONS.map((a) => <button key={a.id} data-action={a.id} role="checkbox" aria-checked={chosen.includes(a.id)} onClick={() => toggle(a.id)}>{a.text}</button>)}</div>
        <button className="file" onClick={send}>File the report</button>
      </>}
    </article>
  );
}
