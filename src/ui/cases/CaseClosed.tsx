import { useEffect } from 'react';
import { CHALLENGES } from '../../challenges/registry.ts';
import { ROOMS, roomById } from '../../content/rooms.ts';
import { AREA_NAMES, type RoomId } from '../../content/world.ts';
import { emit } from '../../core/events.ts';
import { rankOf, type Result } from '../../core/score.ts';
import { getState, setState, toast } from '../../core/store.ts';
import { asset, useMenuKeys } from '../hooks.ts';

/** The ending every case shares: the key arrives, then the result, then what the player now knows. */
export function CaseClosed({ id, result }: { id: RoomId; result: Result }) {
  const room = roomById(id), { closing, lessons } = CHALLENGES[id]!, rank = rankOf(result), ref = useMenuKeys<HTMLElement>();
  const next = ROOMS[ROOMS.indexOf(room) + 1], best = getState().results[id];
  useEffect(() => { emit('sound', id === 'vault' ? 'triumph' : 'solve'); }, [id]);
  const finish = () => {
    setState({ closing: null });
    if (!next) { emit('finale:play'); return; }
    emit('sound', 'unlock');
    toast('mark-open.png', `Case ${next.number} unlocked`, next.built ? `${next.name} is open in ${AREA_NAMES[next.area]}.` : `${next.name} is still being built.`);
  };
  return (
    <div className="veil ending">
      <div className="prize" aria-hidden="true"><i className="rays" /><img className="canister" src={asset('ui/canister.png')} alt="" /><img className="key" src={asset('ui/key.png')} alt="" /></div>
      <section className="closed panel" role="dialog" aria-label={`Case ${room.number} closed`} ref={ref}>
        <header><span>Case {room.number} closed</span><h2>{closing.headline}</h2></header>
        <p>{closing.text}</p>
        <dl>
          <div className={`rank ${rank.toLowerCase()}`}><dt>Rank</dt><dd>{rank}</dd></div>
          <div><dt>Points</dt><dd>{result.score}/{result.max}</dd></div>
          <div><dt>Mistakes</dt><dd>{result.mistakes}</dd></div>
          <div><dt>Hints</dt><dd>{result.hints}</dd></div>
          {best && best.score > result.score && <div><dt>Your best</dt><dd>{best.score}</dd></div>}
        </dl>
        {rank !== 'Gold' && <p className="again">You can go back in and work the case again. Your best result is kept.</p>}
        <h3>What you know now</h3>
        <ul>{lessons.map((l) => <li key={l}>{l}</li>)}</ul>
        <button className="row" onClick={finish}>{closing.button ?? 'Take the key'}</button>
      </section>
    </div>
  );
}
