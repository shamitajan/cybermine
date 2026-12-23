import { ACHIEVEMENTS } from '../content/achievements.ts';
import { ROOMS } from '../content/rooms.ts';
import { metFlag, roomStatus } from '../core/progression.ts';
import { explorationScore, rankOf, totalScore } from '../core/score.ts';
import { setState } from '../core/store.ts';
import { asset, useGame, useMenuKeys } from './hooks.ts';

/** Everything the player has achieved: score, cases and commendations. */
export function CaseFile() {
  const flags = useGame((s) => s.flags), areas = useGame((s) => s.areas), results = useGame((s) => s.results), won = useGame((s) => s.achievements), ref = useMenuKeys<HTMLElement>();
  return (
    <section className="casefile panel" role="dialog" aria-label="Case file" ref={ref}>
      <header><h2>Case file</h2><p className="total"><b>{totalScore(flags, areas, results)}</b> points</p></header>
      <div className="columns">
        <div>
          <h3>Cases</h3>
          <ul className="cases">
            <li><span>Exploring the island</span><b>{explorationScore(flags, areas)}</b></li>
            {ROOMS.map((r) => {
              const res = results[r.id], st = roomStatus(r.id, flags);
              return <li key={r.id} className={st}><span>{r.number} {r.name}</span>{res ? <b className={rankOf(res).toLowerCase()}>{rankOf(res)} {res.score}/{res.max}</b> : <em>{st === 'open' ? 'Open' : flags.has(metFlag(r.keeper)) ? 'Keeper questioned' : 'Sealed'}</em>}</li>;
            })}
          </ul>
        </div>
        <div>
          <h3>Commendations <small>{won.size} of {ACHIEVEMENTS.length}</small></h3>
          <ul className="awards">
            {ACHIEVEMENTS.map((a) => <li key={a.id} className={won.has(a.id) ? 'won' : ''}><img src={asset(`ui/trophy-${won.has(a.id) ? 'on' : 'off'}.png`)} alt={won.has(a.id) ? 'Earned' : 'Not earned'} /><div><b>{a.name}</b><span>{a.how}</span></div></li>)}
          </ul>
        </div>
      </div>
      <button onClick={() => setState({ overlay: null })}>Close the file</button>
    </section>
  );
}
