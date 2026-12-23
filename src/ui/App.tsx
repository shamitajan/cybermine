import type { CSSProperties } from 'react';
import { asset, useGame, useLeaving } from './hooks.ts';
import { CaseFile } from './CaseFile.tsx';
import { Compass } from './Compass.tsx';
import { DialogueBox } from './DialogueBox.tsx';
import { FieldMap } from './FieldMap.tsx';
import { AreaBanner, InteractPrompt, MissionPanel, Toasts } from './Hud.tsx';
import { PauseMenu } from './PauseMenu.tsx';
import { RoomDoor } from './RoomDoor.tsx';
import { Caption, Loading, TitleScreen } from './TitleScreen.tsx';

/** Map marks used as CSS backgrounds. Resolved against the page so they load wherever the game is hosted. */
const mark = (path: string) => `url(${new URL(asset(path), document.baseURI).href})`;
const MARKS = { '--mark-lock': mark('mark-lock.png'), '--mark-open': mark('mark-open.png'), '--mark-star': mark('ui/star.png') };

export function App() {
  const mode = useGame((s) => s.mode), overlay = useGame((s) => s.overlay), room = useGame((s) => s.room);
  const talking = useGame((s) => s.dialogue !== null), scale = useGame((s) => s.scale);
  const { shown, leaving } = useLeaving(overlay);
  return (
    <div className="ui" style={{ '--px': `${scale}px`, ...MARKS } as CSSProperties}>
      {mode === 'loading' && <Loading />}
      {mode === 'title' && <TitleScreen />}
      {mode === 'intro' && <Caption />}
      {mode === 'play' && <>
        <MissionPanel />
        <Compass />
        <AreaBanner />
        {!talking && !room && !overlay && <InteractPrompt />}
        {talking && <DialogueBox />}
        {room && <RoomDoor id={room} />}
        {shown && <div className={`veil ${leaving ? 'leaving' : ''}`} inert={leaving}>
          {shown === 'menu' && <PauseMenu />}
          {shown === 'map' && <FieldMap />}
          {shown === 'casefile' && <CaseFile />}
        </div>}
      </>}
      {!shown && <Toasts />}
    </div>
  );
}
