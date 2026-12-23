import { useState } from 'react';
import { emit } from '../core/events.ts';
import { persist, setMuted, setState } from '../core/store.ts';
import { Controls } from './Controls.tsx';
import { useGame, useMenuKeys } from './hooks.ts';

export function PauseMenu() {
  const [asking, setAsking] = useState(false);
  return asking ? <Restart back={() => setAsking(false)} /> : <Menu onRestart={() => setAsking(true)} />;
}
function Menu({ onRestart }: { onRestart: () => void }) {
  const muted = useGame((s) => s.muted), inside = useGame((s) => s.place !== 'island'), ref = useMenuKeys<HTMLElement>();
  return (
    <section className="menu panel" role="dialog" aria-label="Paused" ref={ref}>
      <h2>Paused</h2>
      <button onClick={() => setState({ overlay: null })}>{inside ? 'Back to the case' : 'Back to the island'}</button>
      {inside && <button onClick={() => { setState({ overlay: null }); emit('room:exit'); }}>Leave the building</button>}
      <button onClick={() => setState({ overlay: 'map' })}>Field map</button>
      <button onClick={() => setState({ overlay: 'casefile' })}>Case file</button>
      <button onClick={() => setMuted(!muted)}>Sound: {muted ? 'off' : 'on'}</button>
      <button onClick={() => { persist(); emit('game:title'); }}>Save and quit to title</button>
      <button onClick={onRestart}>Start over</button>
      <Controls />
    </section>
  );
}
function Restart({ back }: { back: () => void }) {
  const ref = useMenuKeys<HTMLElement>();
  return (
    <section className="menu panel" role="dialog" aria-label="Start over" ref={ref}>
      <h2>Start over?</h2>
      <p>Every case, score and commendation will be erased. This cannot be undone.</p>
      <button onClick={back}>Keep my progress</button>
      <button onClick={() => { emit('game:title'); emit('game:new'); }}>Erase and start over</button>
    </section>
  );
}
