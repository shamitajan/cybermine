import { bearingName, headingName } from '../core/navigation.ts';
import { getState, setState, worldHasFocus, type Overlay } from '../core/store.ts';
import { asset, useGame } from './hooks.ts';

const RING = 13.5, MID = 22.5;

/** Compass and shortcut buttons, top right. The needle is the way you face; the amber pip is the way to go. */
export function Compass() {
  const nav = useGame((s) => s.nav), outside = useGame((s) => s.place === 'island'), chosen = useGame((s) => s.destination !== null);
  const goal = nav?.bearing != null, a = ((nav?.bearing ?? 0) * Math.PI) / 8;
  const px = (n: number) => `calc(var(--px) * ${Math.round(n)})`;
  return (
    <aside className="corner">
      {outside && nav && <div className="compass" role="img" aria-label={`Facing ${headingName(nav.heading)}.${goal ? ` ${nav.label} is ${bearingName(nav.bearing!)}, ${nav.paces} paces away.` : ''}`}>
        <img src={asset('ui/compass.png')} alt="" />
        <img src={asset(`ui/needle-${nav.heading}.png`)} alt="" />
        {goal && <img className="goal" src={asset('ui/pip-goal.png')} alt="" style={{ left: px(MID + Math.sin(a) * RING - 4), top: px(MID - Math.cos(a) * RING - 4) }} />}
      </div>}
      <nav className="shortcuts" aria-label="Shortcuts">
        <Shortcut overlay="map" icon="btn-map" name="Map" hint="M" />
        <Shortcut overlay="casefile" icon="btn-case" name="Case file" hint="C" />
        <Shortcut overlay="menu" icon="btn-pause" name="Pause" hint="Esc" />
      </nav>
      {outside && goal && <p className="heading-to">{chosen && <img src={asset('ui/flag.png')} alt="Destination:" />}{nav.label}<small>{nav.paces <= 3 ? 'here' : `${nav.paces} paces`}</small></p>}
    </aside>
  );
}
function Shortcut({ overlay, icon, name, hint }: { overlay: NonNullable<Overlay>; icon: string; name: string; hint: string }) {
  const open = () => { if (worldHasFocus() || getState().overlay) setState({ overlay: getState().overlay === overlay ? null : overlay }); };
  return <button tabIndex={-1} title={`${name} (${hint})`} aria-label={name} onClick={open}><img src={asset(`ui/${icon}.png`)} alt="" /><kbd>{hint}</kbd></button>;
}
