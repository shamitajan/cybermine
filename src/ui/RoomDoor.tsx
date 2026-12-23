import { roomById } from '../content/rooms.ts';
import type { RoomId } from '../content/world.ts';
import { emit } from '../core/events.ts';
import { arrivedFlag, previousRoom, roomStatus } from '../core/progression.ts';
import { rankOf } from '../core/score.ts';
import { setState } from '../core/store.ts';
import { asset, useGame, useMenuKeys } from './hooks.ts';

/** The introduction at a case's door: a way in, or the reason there isn't one. */
export function RoomDoor({ id }: { id: RoomId }) {
  const flags = useGame((s) => s.flags), best = useGame((s) => s.results[id]), ref = useMenuKeys<HTMLElement>();
  const r = roomById(id), status = roomStatus(id, flags), prev = previousRoom(id), locked = status === 'locked', opens = !locked && r.built;
  const news = locked ? `Sealed by CAVE-IN. Solve Case ${prev!.number}, ${prev!.name}, to recover this key.`
    : !r.built ? 'You have the key, but this case is still being built. It can\u2019t be played yet.'
    : status === 'solved' ? `Case closed.${best ? ` Best result: ${rankOf(best)}, ${best.score} of ${best.max} points.` : ''} You can go back in at any time.`
    : 'The door is open. The investigation starts inside.';
  const go = status === 'solved' ? 'Go back inside' : flags.has(arrivedFlag(id)) ? 'Continue investigation' : 'Begin investigation';
  return (
    <div className="veil">
      <section className={`door panel ${opens ? 'open' : 'locked'}`} role="dialog" aria-label={r.name} ref={ref}>
        <header><img src={asset(locked ? 'mark-lock.png' : 'mark-open.png')} alt="" /><div><span>Case {r.number}</span><h2>{r.name}</h2></div></header>
        <p className="topic">{r.topic}</p>
        <p>{r.brief}</p>
        <ul>{r.skills.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="status">{news}</p>
        {opens && <button className="begin" onClick={() => emit('room:enter', id)}>{go}</button>}
        <button onClick={() => setState({ room: null })}>Step back</button>
      </section>
    </div>
  );
}
