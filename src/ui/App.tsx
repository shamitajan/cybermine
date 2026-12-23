import type { CSSProperties } from 'react';
import { useGame } from './hooks.ts';
import { DialogueBox } from './DialogueBox.tsx';
import { FieldMap } from './FieldMap.tsx';
import { AreaBanner, InteractPrompt, MissionPanel } from './Hud.tsx';
import { PauseMenu } from './PauseMenu.tsx';
import { RoomDoor } from './RoomDoor.tsx';
import { Caption, Loading, TitleScreen } from './TitleScreen.tsx';

export function App() {
  const mode = useGame((s) => s.mode), overlay = useGame((s) => s.overlay), room = useGame((s) => s.room);
  const talking = useGame((s) => s.dialogue !== null), scale = useGame((s) => s.scale);
  return (
    <div className="ui" style={{ '--px': `${scale}px` } as CSSProperties}>
      {mode === 'loading' && <Loading />}
      {mode === 'title' && <TitleScreen />}
      {mode === 'intro' && <Caption />}
      {mode === 'play' && <>
        <MissionPanel />
        <AreaBanner />
        {!talking && !room && !overlay && <InteractPrompt />}
        {talking && <DialogueBox />}
        {room && <RoomDoor id={room} />}
        {overlay === 'menu' && <PauseMenu />}
        {overlay === 'map' && <FieldMap />}
      </>}
    </div>
  );
}
