import { useEffect, useRef, useState } from 'react';
import { CAST } from '../content/dialogue.ts';
import { emit } from '../core/events.ts';
import { advanceDialogue, chooseTopic } from '../core/store.ts';
import { asset, useAction, useGame } from './hooks.ts';

const CHARS_PER_TICK = 1, TICK = 18;

export function DialogueBox() {
  const d = useGame((s) => s.dialogue)!;
  const line = d.lines[d.index]!, cast = CAST[line.who]!;
  const key = `${line.who}:${line.text}`;
  const [typed, setTyped] = useState({ key, n: 0 });
  const typing = useRef<ReturnType<typeof setInterval>>(undefined);
  const n = typed.key === key ? typed.n : 0;
  const done = d.choosing || n >= line.text.length;

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTyped({ key, n: line.text.length }); return; }
    let i = 0;
    const t = typing.current = setInterval(() => {
      i += CHARS_PER_TICK;
      setTyped({ key, n: i });
      if (i % 3 === 1 && /\w/.test(line.text[i - 1] ?? '')) emit('sound', 'blip');
      if (i >= line.text.length) clearInterval(t);
    }, TICK);
    return () => clearInterval(t);
  }, [key, line.text]);

  const press = () => {
    if (done) return advanceDialogue();
    // Stop the typing too, or its next letter would take the finished line away again.
    clearInterval(typing.current);
    setTyped({ key, n: line.text.length });
  };
  useAction(press);
  const plain = line.who === 'note', enemy = line.who === 'cavein';

  return (
    <section className={`dialogue panel ${plain ? 'plain' : ''} ${enemy ? 'enemy' : ''}`} aria-label={cast.name || 'Description'}>
      {!plain && !enemy && <img className="portrait" src={asset(`portraits/${line.who}.png`)} alt="" />}
      <div className="words">
        {cast.name && <h2>{cast.name} <small>{cast.role}</small></h2>}
        {d.choosing
          ? <ul className="topics">
              {[...d.topics.map((t) => t.label), 'That\u2019s all for now'].map((label, i) => (
                <li key={label}><button tabIndex={-1} className={`${i === d.cursor ? 'on' : ''} ${d.asked.includes(label) ? 'asked' : ''}`} onClick={() => chooseTopic(i)}>{label}</button></li>
              ))}
            </ul>
          : <p onClick={press}><span className="sr">{line.text}</span><span aria-hidden="true">{line.text.slice(0, n)}<span className="ghost">{line.text.slice(n)}</span></span></p>}
      </div>
      {done && !d.choosing && <button className="next" tabIndex={-1} onClick={press} aria-label="Next" />}
    </section>
  );
}
