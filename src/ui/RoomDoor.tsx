import { roomById } from '../content/rooms.ts';
import type { RoomId } from '../content/world.ts';
import { previousRoom, roomStatus } from '../core/progression.ts';
import { setState } from '../core/store.ts';
import { asset, useAction, useGame, useMenuKeys } from './hooks.ts';

/** The security panel shown at a challenge door. */
export function RoomDoor({ id }: { id: RoomId }) {
  const flags = useGame((s) => s.flags), ref = useMenuKeys<HTMLElement>();
  const r = roomById(id), locked = roomStatus(id, flags) === 'locked', prev = previousRoom(id);
  const close = () => setState({ room: null });
  useAction(close);
  return (
    <div className="veil">
      <section className={`door panel ${locked ? 'locked' : 'open'}`} role="dialog" aria-label={r.name} ref={ref}>
        <header><img src={asset(locked ? 'mark-lock.png' : 'mark-open.png')} alt="" /><div><span>Case {r.number}</span><h2>{r.name}</h2></div></header>
        <p className="topic">{r.topic}</p>
        <p>{r.brief}</p>
        <ul>{r.skills.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="status">{locked
          ? prev ? `Sealed by CAVE-IN. Solve Case ${prev.number}, ${prev.name}, to recover this key.` : 'Sealed by CAVE-IN. Question all six keepers and report to Chief Brandt to have this lock released.'
          : 'Lock released. This case opens in the next chapter of CYBERMINE.'}</p>
        <button onClick={close}>Step back</button>
      </section>
    </div>
  );
}
