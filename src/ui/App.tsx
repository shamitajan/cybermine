import type { CSSProperties } from 'react';
import { setState, worldHasFocus } from '../core/store.ts';
import { asset, useGame, useLeaving } from './hooks.ts';
import { CaseClosed } from './cases/CaseClosed.tsx';
import { CasePanel } from './cases/CasePanel.tsx';
import { CaseFile } from './CaseFile.tsx';
import { Compass } from './Compass.tsx';
import { DialogueBox } from './DialogueBox.tsx';
import { Epilogue } from './Epilogue.tsx';
import { FieldMap } from './FieldMap.tsx';
import { AreaBanner, InteractPrompt, MissionPanel, RoomStrip, Toasts } from './Hud.tsx';
import { PauseMenu } from './PauseMenu.tsx';
import { TouchStick } from './TouchStick.tsx';
import { SoundSettings } from './SoundSettings.tsx';
import { RoomDoor } from './RoomDoor.tsx';
import { Caption, Loading, TitleScreen } from './TitleScreen.tsx';

/** Map marks used as CSS backgrounds. Resolved against the page so they load wherever the game is hosted. */
const mark = (path: string) => `url(${new URL(asset(path), document.baseURI).href})`;
const MARKS = { '--mark-lock': mark('mark-lock.png'), '--mark-open': mark('mark-open.png'), '--mark-star': mark('ui/star.png') };

export function App() {
  const mode = useGame((s) => s.mode), overlay = useGame((s) => s.overlay), room = useGame((s) => s.room);
  const inside = useGame((s) => s.place !== 'island'), panel = useGame((s) => s.panel), closing = useGame((s) => s.closing), epilogue = useGame((s) => s.epilogue);
  const talking = useGame((s) => s.dialogue !== null), scale = useGame((s) => s.scale), touch = useGame((s) => s.touch), walking = useGame(worldHasFocus);
  const { shown, leaving } = useLeaving(overlay);
  return (
    <div className={`ui ${touch ? 'touch' : ''}`} style={{ '--px': `${scale}px`, ...MARKS } as CSSProperties}>
      {mode === 'loading' && <Loading />}
      {mode === 'title' && <TitleScreen />}
      {mode === 'intro' && <Caption />}
      {mode === 'play' && <>
        {touch && walking && <TouchStick />}
        {inside ? <RoomStrip /> : <MissionPanel />}
        <Compass />
        <AreaBanner />
        {!talking && !room && !overlay && !panel && !closing && !epilogue && <InteractPrompt />}
        {talking && <DialogueBox />}
        {room && <RoomDoor id={room} />}
        {panel && <CasePanel panel={panel} />}
        {epilogue && <Epilogue />}
        {closing && <CaseClosed {...closing} />}
        {shown && <div className={`veil ${leaving ? 'leaving' : ''}`} inert={leaving}>
          {shown === 'menu' && <PauseMenu />}
          {shown === 'sound' && <section className="menu panel" role="dialog" aria-label="Sound"><h2>Sound</h2><SoundSettings back={() => setState({ overlay: 'menu' })} /></section>}
          {shown === 'map' && <FieldMap />}
          {shown === 'casefile' && <CaseFile />}
        </div>}
      </>}
      {!shown && !panel && <Toasts />}
    </div>
  );
}
