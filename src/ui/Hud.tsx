import { ROOMS } from '../content/rooms.ts';
import { metFlag, objective, roomStatus } from '../core/progression.ts';
import { areaLabel } from '../core/store.ts';
import { emit } from '../core/events.ts';
import { useGame } from './hooks.ts';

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
