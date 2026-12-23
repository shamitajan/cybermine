import { CAST } from '../content/dialogue.ts';
import { ROOMS, roomById } from '../content/rooms.ts';
import { BUILDINGS, NPCS, WORLD_H, WORLD_W, type BuildingId } from '../content/world.ts';
import { buildingLabel } from '../core/navigation.ts';
import { metFlag, objective, roomStatus } from '../core/progression.ts';
import { setDestination, setState } from '../core/store.ts';
import { asset, useGame, useMenuKeys } from './hooks.ts';

const spot = (x: number, y: number) => ({ left: `${(x / WORLD_W) * 100}%`, top: `${(y / WORLD_H) * 100}%` });
const STATUS = { locked: 'Locked', open: 'Unlocked', solved: 'Solved' } as const;
const KEY_PEOPLE = NPCS.filter((n) => n.id === 'chief' || ROOMS.some((r) => r.keeper === n.id));

/** Stand each person clear of their building's symbol and name, on the side where they really are. */
function beside(n: (typeof NPCS)[number]) {
  const b = BUILDINGS.reduce((a, e) => (Math.hypot(e.x - n.x, e.y - n.y) < Math.hypot(a.x - n.x, a.y - n.y) ? e : a));
  return spot(b.x + Math.sign(n.x - b.x) * 62, b.y - 14);
}

export function FieldMap() {
  const flags = useGame((s) => s.flags), at = useGame((s) => s.position), heading = useGame((s) => s.nav?.heading ?? 0), goal = useGame((s) => s.destination);
  const ref = useMenuKeys<HTMLElement>(), wanted = objective(flags).targets.flatMap((t) => ('npc' in t ? [t.npc] : []));
  const wantedDoor = objective(flags).targets.flatMap((t) => ('building' in t ? [t.building] : []))[0];
  const status = (id: BuildingId) => (id === 'hq' ? null : roomStatus(id, flags));
  const pick = (id: BuildingId) => setDestination(goal === id ? null : id);
  const places = ['hq' as const, ...ROOMS.map((r) => r.id)];
  return (
    <section className="map panel" role="dialog" aria-label="Field map" ref={ref}>
      <div className="chart">
        <img className="paper" src={asset('ui/chart.png')} alt="" />
        {KEY_PEOPLE.map((n) => <img key={n.id} className={`person ${wanted.includes(n.id) ? 'wanted' : ''}`} src={asset(`ui/head-${n.id}.png`)} style={beside(n)} alt="" title={`${CAST[n.id]!.name}${flags.has(metFlag(n.id)) ? '' : ' (not met yet)'}`} />)}
        {places.map((id) => {
          const b = BUILDINGS.find((e) => e.id === id)!, st = status(id);
          return (
            <button key={id} tabIndex={-1} className={`pin ${st ?? 'hq'} ${wantedDoor === id ? 'next' : ''} ${goal === id ? 'goal' : ''}`} style={spot(b.x, b.y - 26)} onClick={() => pick(id)} title={`Guide me to ${buildingLabel(id)}`} data-place={id}>
              <img src={asset(`ui/map-${id}.png`)} alt="" />
              {st && <i className={`state ${st}`} />}
              {goal === id && <img className="flag" src={asset('ui/flag.png')} alt="" />}
              <span>{buildingLabel(id)}</span>
            </button>
          );
        })}
        {at && <img className="you" src={asset('ui/you.png')} style={{ ...spot(at.x, at.y - 10), rotate: `${heading * 45}deg` }} alt="You are here" />}
      </div>
      <div className="side">
        <h2>Field map</h2>
        <ul className="places" aria-label="Destinations">
          <li><button data-first={goal === null || undefined} aria-pressed={goal === null} onClick={() => setDestination(null)}>Follow the mission</button></li>
          {places.map((id) => { const st = status(id); return <li key={id}><button data-first={goal === id || undefined} aria-pressed={goal === id} onClick={() => pick(id)}>{id === 'hq' ? buildingLabel(id) : `${roomById(id).number} ${roomById(id).name}`}{st && <small className={st}>{STATUS[st]}</small>}</button></li>; })}
        </ul>
        <ul className="legend" aria-label="Legend">
          <li><img src={asset('ui/you.png')} alt="" />You</li>
          <li><img src={asset('ui/flag.png')} alt="" />Destination</li>
          <li><i className="state locked" />Locked</li>
          <li><img src={asset('ui/head-chief.png')} alt="" />Chief, keepers</li>
          <li><i className="state open" />Unlocked</li>
          <li><i className="state solved" />Solved</li>
        </ul>
        <button className="fold" onClick={() => setState({ overlay: null })}>Fold the map</button>
      </div>
    </section>
  );
}
