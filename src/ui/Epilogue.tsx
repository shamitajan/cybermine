import { ACHIEVEMENTS } from '../content/achievements.ts';
import { ROOMS } from '../content/rooms.ts';
import { emit } from '../core/events.ts';
import { rankOf, totalScore } from '../core/score.ts';
import { persist, setState } from '../core/store.ts';
import { asset, useGame, useMenuKeys } from './hooks.ts';

/** The last page of the story: what the player did, and somewhere to go next. */
export function Epilogue() {
  const flags = useGame((s) => s.flags), areas = useGame((s) => s.areas), results = useGame((s) => s.results), won = useGame((s) => s.achievements), ref = useMenuKeys<HTMLElement>();
  return (
    <div className="veil epilogue">
      <section className="panel" role="dialog" aria-label="The island is safe" ref={ref}>
        <img className="logo" src={asset('logo.png')} alt="CYBERMINE" />
        <h2>The island is safe</h2>
        <p>One letter opened the gate. You followed it through six locked doors, all the way to the last one, and shut it behind you. CAVE-IN has gone quiet. The next message on the island is Juno’s, and it’s about the tide.</p>
        <ul aria-label="Your cases">{ROOMS.map((r) => { const x = results[r.id]; return <li key={r.id}><span>{r.number} {r.name}</span>{x && <b className={rankOf(x).toLowerCase()}>{rankOf(x)} {x.score}</b>}</li>; })}</ul>
        <p className="total">Investigator, you scored <b>{totalScore(flags, areas, results)}</b> points and earned <b>{won.size}</b> of {ACHIEVEMENTS.length} commendations.</p>
        <div className="buttons"><button className="begin" onClick={() => setState({ epilogue: false })}>Explore the island</button><button onClick={() => { persist(); emit('game:title'); }}>Save and quit to title</button></div>
      </section>
    </div>
  );
}
