import { ROOMS } from '../content/rooms.ts';
import { BUILDINGS, WORLD_H, WORLD_W } from '../content/world.ts';
import { roomStatus } from '../core/progression.ts';
import { areaLabel, setState } from '../core/store.ts';
import { asset, useAction, useGame, useMenuKeys } from './hooks.ts';

const spot = (x: number, y: number) => ({ left: `${(x / WORLD_W) * 100}%`, top: `${(y / WORLD_H) * 100}%` });

export function FieldMap() {
  const flags = useGame((s) => s.flags), areas = useGame((s) => s.areas), at = useGame((s) => s.position), ref = useMenuKeys<HTMLElement>();
  const close = () => setState({ overlay: null });
  useAction(close);
  const hq = BUILDINGS.find((b) => b.id === 'hq')!;
  return (
    <div className="veil">
      <section className="map panel" role="dialog" aria-label="Field map" ref={ref}>
        <h2>Field map</h2>
        <div className="chart">
          <img src={asset('chart.png')} alt="CYBERMINE Island" />
          <span className="pin hq" style={spot(hq.x, hq.y - 20)}><i />Headquarters</span>
          {ROOMS.map((r) => {
            const b = BUILDINGS.find((e) => e.id === r.id)!, known = areas.has(r.area);
            return <span key={r.id} className={`pin ${known ? roomStatus(r.id, flags) : 'unknown'}`} style={spot(b.x, b.y - 20)}><i />{known ? r.name : areaLabel(r.area)}</span>;
          })}
          {at && <span className="pin you" style={spot(at.x, at.y)}><i />You</span>}
        </div>
        <button onClick={close}>Fold the map</button>
      </section>
    </div>
  );
}
