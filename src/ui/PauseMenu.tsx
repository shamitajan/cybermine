import { emit } from '../core/events.ts';
import { persist, setMuted, setState } from '../core/store.ts';
import { Controls } from './Controls.tsx';
import { useGame, useMenuKeys } from './hooks.ts';

export function PauseMenu() {
  const muted = useGame((s) => s.muted), ref = useMenuKeys<HTMLElement>();
  return (
    <div className="veil">
      <section className="menu panel" role="dialog" aria-label="Paused" ref={ref}>
        <h2>Paused</h2>
        <button onClick={() => setState({ overlay: null })}>Back to the island</button>
        <button onClick={() => setState({ overlay: 'map' })}>Field map</button>
        <button onClick={() => setMuted(!muted)}>Sound: {muted ? 'off' : 'on'}</button>
        <button onClick={() => { persist(); emit('game:title'); }}>Save and quit to title</button>
        <Controls />
      </section>
    </div>
  );
}
