import { useState } from 'react';
import { MESSAGES, PLAIN, blank, current, light, restore, result, takeHint, textOf, turn, unlock, type CipherState, type Outcome } from '../../challenges/cipher/case.ts';
import { ABC, SIGNS, lamps, letters } from '../../challenges/cipher/codes.ts';
import { emit } from '../../core/events.ts';
import { closeCase, getState, saveCase } from '../../core/store.ts';
import { asset, useGame, useMenuKeys } from '../hooks.ts';
import { Paper, StatusNote, leave, type Note } from './parts.tsx';

const load = () => restore(getState().cases.cipher);
const save = (s: CipherState) => saveCase('cipher', s);

export function CipherPanel({ panel }: { panel: string }) {
  return panel === 'bench' ? <Bench /> : panel === 'chest' ? <Chest /> : <Book />;
}
function Book() {
  return (
    <Paper title="On hidden writing" foot="A pencil note in the margin: the runestone outside uses these signs too.">
      <div className="pages">
        <div><h3>The moved alphabet</h3><p>Every letter steps forward by the same number of places. To read it, step back.</p><p>With 25 possible steps, a patient reader needs no key at all.</p></div>
        <div><h3>The sixty-four signs</h3><p className="address">A&ndash;Z a&ndash;z 0&ndash;9 + /</p><p>Not a secret, only another alphabet. Each sign stands for a row of lamps, on or off. Six lamps make sixty-four patterns, one for each sign.</p><p>An ordinary letter needs a row of eight. So light the signs, join the rows, and cut again.</p></div>
      </div>
    </Paper>
  );
}

type Tool = 'wheel' | 'lamps';
function Bench() {
  const s = restore(useGame((g) => g.cases.cipher)), ref = useMenuKeys<HTMLElement>(), now = current(s);
  const [tool, setTool] = useState<Tool>('wheel'), [note, setNote] = useState<Note | null>(null);
  const act = (o: Outcome) => { save(o.state); setNote(o); emit('sound', o.ok ? (o.points > 0 ? 'discover' : 'select') : 'wrong'); };
  return (
    <section className="terminal bench" role="dialog" aria-label="Quill's bench" ref={ref}>
      <header>
        <h2>Quill&rsquo;s bench</h2>
        <p><span>Messages read <b>{s.solved}/3</b></span><span>Points <b data-score>{result(s).score}</b></span></p>
        <button onClick={leave} aria-label="Leave the bench"><kbd>Esc</kbd> Leave</button>
      </header>
      <div className="slips">
        {MESSAGES.map((_, i) => {
          const found = i < s.solved || now === i;
          return <article key={i} className={`slip ${now === i ? 'now' : ''} ${i < s.solved ? 'read' : ''}`} aria-label={`Message ${i + 1}`}>
            <h3>Message {i + 1}{i === 2 && s.unwrapped && s.solved < 3 ? ', one layer off' : ''}</h3>
            {found ? <><p className="address code">{textOf(s, i)}</p>{i < s.solved && <p className="plain">{PLAIN[i]}</p>}</> : <p className="lost">Not found yet</p>}
          </article>;
        })}
      </div>
      <div className="tools">
        <div className="tabs" role="tablist">
          <button role="tab" data-first aria-selected={tool === 'wheel'} onClick={() => setTool('wheel')}>Letter wheel</button>
          <button role="tab" aria-selected={tool === 'lamps'} onClick={() => setTool('lamps')}>Lamp machine</button>
        </div>
        {tool === 'wheel' ? <Wheel ready={now !== null} onRun={(n) => act(turn(load(), n))} /> : <Lamps text={now === null ? null : textOf(s, now)} onRun={(a, b) => act(light(load(), a, b))} />}
      </div>
      <footer>
        <StatusNote note={note} idle={s.done ? 'Case closed. Your best result is kept.' : s.solved === 3 ? 'All three messages are read. The chest is waiting.' : now === null ? 'Nothing left to read here. The last message says where to look next.' : 'Which tool suits this message? Work it out, then pull the lever.'} />
        {s.done ? <button onClick={() => { save(blank()); leave(); }}>Work the case again</button> : <button onClick={() => act(takeHint(load()))}>Ask Quill <small>-5</small></button>}
      </footer>
    </section>
  );
}

function Dial({ name, value, min, max, set, wrap }: { name: string; value: number; min: number; max: number; set: (n: number) => void; wrap?: boolean }) {
  const step = (by: number) => { emit('sound', 'blip'); const n = value + by; set(n < min ? (wrap ? max : min) : n > max ? (wrap ? min : max) : n); };
  return <div className="dial" role="group" aria-label={name}><span>{name}</span><button aria-label={`${name}: less`} onClick={() => step(-1)}>&lsaquo;</button><b data-dial={name}>{value}</b><button aria-label={`${name}: more`} onClick={() => step(1)}>&rsaquo;</button></div>;
}

/** Outer ring: the letter as written. Inner ring: the letter it stands for. */
function Wheel({ ready, onRun }: { ready: boolean; onRun: (back: number) => void }) {
  const [back, setBack] = useState(0), at = (i: number, r: number) => { const a = (i / 26) * Math.PI * 2; return { x: 100 + Math.sin(a) * r, y: 100 - Math.cos(a) * r }; };
  return (
    <div className="instrument">
      <svg className="wheel" viewBox="0 0 200 200" role="img" aria-label={`With the wheel moved back ${back}, a written D stands for ${ABC[(3 - back + 26) % 26]}`}>
        <circle cx="100" cy="100" r="98" className="rim" /><circle cx="100" cy="100" r="92" className="outer" /><circle cx="100" cy="100" r="70" className="inner" /><circle cx="100" cy="100" r="46" className="hub" />
        {[...ABC].map((c, i) => { const o = at(i, 81), n = at(i, 58), a = at(i + 0.5, 92), b = at(i + 0.5, 46); return <g key={c}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} /><text x={o.x} y={o.y}>{c}</text><text className="in" x={n.x} y={n.y}>{ABC[(i - back + 26) % 26]}</text></g>; })}
        <text className="key" x="100" y="88">OUT: WRITTEN</text><text className="key in" x="100" y="106">IN: MEANT</text>
      </svg>
      <div className="settings">
        <p>Turn the inner ring until each written letter sits over the letter it stands for.</p>
        <Dial name="Move back" value={back} min={0} max={25} set={setBack} wrap />
        <button className="lever" disabled={!ready} onClick={() => onRun(back)}>Pull the lever</button>
      </div>
    </div>
  );
}

/** Signs become rows of lamps; the same lamps, cut elsewhere, become letters. */
function Lamps({ text, onRun }: { text: string | null; onRun: (perSign: number, perLetter: number) => void }) {
  const [perSign, setSign] = useState(4), [perLetter, setLetter] = useState(5), signs = [...(text ?? '')].filter((c) => SIGNS.includes(c)).slice(0, 4);
  const row = lamps(signs.join(''), perSign), out = letters(row, perLetter), hue = (i: number, size: number) => (Math.floor(i / size) % 2 ? 'b' : 'a');
  return (
    <div className="instrument column">
      <p>The first four signs, as lamps. Below them, the same lamps cut into letters.</p>
      <div className="lamps" role="img" aria-label={`Lamps ${row}, printing ${out}`} style={{ gridTemplateColumns: `repeat(${Math.max(row.length, 1)}, 1fr)` }}>
        {signs.map((c, i) => <b key={i} className={`sign ${hue(i, 1)}`} style={{ gridColumn: `span ${perSign}` }}>{c}</b>)}
        {[...row].map((v, i) => <i key={i} className={`${v === '1' ? 'on' : ''} ${i % perLetter === 0 && i ? 'cut' : ''}`} />)}
        {[...out].map((c, i) => <b key={`o${i}`} className={`printed ${hue(i, 1)}`} style={{ gridColumn: `span ${perLetter}` }}>{c === ' ' ? '\u2423' : c}</b>)}
      </div>
      <div className="settings wide">
        <Dial name="Lamps per sign" value={perSign} min={4} max={8} set={setSign} />
        <Dial name="Lamps per letter" value={perLetter} min={5} max={8} set={setLetter} />
        <button className="lever" disabled={!text} onClick={() => onRun(perSign, perLetter)}>Pull the lever</button>
      </div>
    </div>
  );
}

function Chest() {
  const [words, setWords] = useState(''), [note, setNote] = useState<Note | null>(null), ref = useMenuKeys<HTMLElement>();
  const go = () => { const o = unlock(load(), words); save(o.state); setNote(o); if (o.ok) closeCase('cipher', result(o.state)); else emit('sound', 'locked'); };
  return (
    <section className="paper panel chest" role="dialog" aria-label="The locked chest" ref={ref}>
      <img src={asset('ui/lock.png')} alt="" />
      <h2>A lock for two words</h2>
      <form onSubmit={(e) => { e.preventDefault(); go(); }}>
        <input data-first aria-label="Access key" value={words} maxLength={26} autoComplete="off" spellCheck={false} onChange={(e) => { setWords(e.target.value.toUpperCase()); setNote(null); }} onKeyDown={(e) => { if (e.key === 'Escape') leave(); }} />
        <button className="lever">Open</button>
      </form>
      <p className="foot" role="status">{note ? `${note.title}. ${note.text}${note.points ? ` (${note.points})` : ''}` : 'Type the access key and press Enter.'}</p>
      <button className="row" type="button" onClick={leave}>Step back</button>
    </section>
  );
}
