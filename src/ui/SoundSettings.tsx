import { emit } from '../core/events.ts';
import { LOUDEST, type SoundLevels } from '../core/storage.ts';
import { setMuted, setSound } from '../core/store.ts';
import { useGame, useMenuKeys } from './hooks.ts';

const SLIDERS: [keyof SoundLevels, string][] = [['master', 'Master'], ['music', 'Music'], ['effects', 'Effects']];

/** Volumes, on the title screen and in the pause menu. The music plays while this is open, so the player can hear what they are choosing. */
export function SoundSettings({ back }: { back: () => void }) {
  const muted = useGame((s) => s.muted), levels = useGame((s) => s.sound), ref = useMenuKeys<HTMLDivElement>();
  return (
    <div className="sound" ref={ref}>
      {SLIDERS.map(([id, name]) => (
        <label key={id} className={muted ? 'quiet' : ''}>
          <span>{name}</span>
          <input type="range" min={0} max={LOUDEST} step={1} value={levels[id]} aria-label={`${name} volume`} aria-valuetext={`${levels[id] * 10}%`} style={{ '--at': levels[id] / LOUDEST } as React.CSSProperties}
            onChange={(e) => { setSound({ [id]: Number(e.target.value) }); emit('sound', 'blip'); }} />
          <output>{levels[id]}</output>
        </label>
      ))}
      <button aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? 'Sound is off: turn it on' : 'Mute all sound'}</button>
      <button onClick={back}>Back</button>
    </div>
  );
}
