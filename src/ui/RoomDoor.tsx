import { roomById } from '../content/rooms.ts';
import type { RoomId } from '../content/world.ts';
import { previousRoom, roomStatus } from '../core/progression.ts';
import { emit } from '../core/events.ts';
import { rankOf } from '../core/score.ts';
import { setState } from '../core/store.ts';
import { asset, useGame, useMenuKeys } from './hooks.ts';

/** The security panel shown at a challenge door. */
export function RoomDoor({ id }: { id: RoomId }) {
  const flags = useGame((s) => s.flags), ref = useMenuKeys<HTMLElement>();
  const r = roomById(id), locked = roomStatus(id, flags) === 'locked', prev = previousRoom(id), best = useGame((s) => s.results[id]);
  const solved = roomStatus(id, flags) === 'solved';
  const close = () => setState({ room: null });
  return (
    <div className="veil">
      <section className={`door panel ${locked ? 'locked' : 'open'}`} role="dialog" aria-label={r.name} ref={ref}>
        <header><img src={asset(locked ? 'mark-lock.png' : 'mark-open.png')} alt="" /><div><span>Case {r.number}</span><h2>{r.name}</h2></div></header>
        <p className="topic">{r.topic}</p>
        <p>{r.brief}</p>
        <ul>{r.skills.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="status">{locked
          ? prev ? `Sealed by CAVE-IN. Solve Case ${prev.number}, ${prev.name}, to recover this key.` : 'Sealed by CAVE-IN. Question all six keepers and report to Chief Brandt to have this lock released.'
          : solved ? `Case closed.${best ? ` Best result: ${rankOf(best)}, ${best.score} of ${best.max} points.` : ''} You can go back in at any time.`
          : r.built ? 'Lock released. The door is open.'
          : 'Lock released. This case opens in the next chapter of CYBERMINE.'}</p>
        {!locked && r.built && <button onClick={() => emit('room:enter', id)}>{solved ? 'Go back in' : 'Go inside'}</button>}
        <button onClick={close}>Step back</button>
      </section>
    </div>
  );
}
