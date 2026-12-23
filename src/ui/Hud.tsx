import { CHALLENGES } from '../challenges/registry.ts';
import { ROOMS, roomById } from '../content/rooms.ts';
import { metFlag, objective, roomStatus } from '../core/progression.ts';
import { areaLabel } from '../core/store.ts';
import { emit } from '../core/events.ts';
import { asset, useGame } from './hooks.ts';

export function MissionPanel() {
  const flags = useGame((s) => s.flags), o = objective(flags);
  return (
    <section className="mission panel" aria-label="Current mission">
      <h2 key={o.title}>{o.title}</h2>
      <p>{o.detail}</p>
      <CasePips />
    </section>
  );
}
/** Inside a building the mission shrinks to one line, so the room can be seen. */
export function RoomStrip() {
  const place = useGame((s) => s.place), saved = useGame((s) => (s.place === 'island' ? undefined : s.cases[s.place]));
  if (place === 'island') return null;
  const r = roomById(place);
  return <section className="strip" aria-label="Current mission"><b>Case {r.number}: {r.name}</b><span>{CHALLENGES[place]?.goal(saved)}</span></section>;
}
/** One crystal per case: hollow, keeper questioned, or solved. */
export function CasePips() {
  const flags = useGame((s) => s.flags);
  return (
    <ol className="pips" aria-label="Cases">
      {ROOMS.map((r) => {
        const st = roomStatus(r.id, flags) === 'solved' ? 'solved' : flags.has(metFlag(r.keeper)) ? 'met' : 'unknown';
        return <li key={r.id} className={st} title={`Case ${r.number}: ${r.name}`}><span>{r.number}: {st === 'met' ? 'keeper questioned' : st}</span></li>;
      })}
    </ol>
  );
}
export function AreaBanner() {
  const area = useGame((s) => s.area);
  return area ? <div className="area" key={area} aria-live="polite">{areaLabel(area)}</div> : null;
}
export function InteractPrompt() {
  const p = useGame((s) => s.prompt);
  return p ? <button className="prompt" tabIndex={-1} onClick={() => emit('world:interact')}><kbd>E</kbd> {p.verb} {p.label}</button> : null;
}
/** Brief notices for commendations and unlocked cases. */
export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return <div className="toasts" role="status">{toasts.slice(0, 3).map((t) => <div key={t.id} className="toast"><img src={asset(t.icon)} alt="" /><div><b>{t.title}</b><span>{t.text}</span></div></div>)}</div>;
}
