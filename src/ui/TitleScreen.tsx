import { useState } from 'react';
import { emit } from '../core/events.ts';
import { hasSave } from '../core/store.ts';
import { Controls } from './Controls.tsx';
import { SoundSettings } from './SoundSettings.tsx';
import { asset, useGame, useMenuKeys } from './hooks.ts';

export function Loading() {
  const p = useGame((s) => s.loadProgress);
  return <div className="loading" role="status"><span>Opening CYBERMINE</span><div className="bar"><i style={{ width: `${Math.round(p * 100)}%` }} /></div></div>;
}

export function TitleScreen() {
  const [page, setPage] = useState<'menu' | 'controls' | 'sound' | 'confirm'>('menu');
  return (
    <div className="title">
      <h1><img className="logo" src={asset('logo.png')} alt="CYBERMINE" /></h1>
      <p className="tagline">One breach. Six challenges. Can you escape before the attacker takes control?</p>
      {page === 'menu' && <MainMenu onControls={() => setPage('controls')} onSound={() => setPage('sound')} onRestart={() => setPage('confirm')} />}
      {page === 'controls' && <Sheet back={() => setPage('menu')}><Controls /></Sheet>}
      {page === 'sound' && <section className="menu panel" aria-label="Sound"><SoundSettings back={() => setPage('menu')} /></section>}
      {page === 'confirm' && <Confirm back={() => setPage('menu')} />}
      <p className="build">Version {__BUILD__}</p>
    </div>
  );
}
function MainMenu({ onControls, onSound, onRestart }: { onControls: () => void; onSound: () => void; onRestart: () => void }) {
  const ref = useMenuKeys<HTMLElement>(), saved = hasSave();
  return (
    <nav className="menu panel" ref={ref} aria-label="Main menu">
      {saved && <button onClick={() => emit('game:continue')}>Continue investigation</button>}
      <button onClick={() => (saved ? onRestart() : emit('game:new'))}>New investigation</button>
      <button onClick={onControls}>Controls</button>
      <button onClick={onSound}>Sound</button>
    </nav>
  );
}
function Confirm({ back }: { back: () => void }) {
  const ref = useMenuKeys<HTMLDivElement>();
  return (
    <div className="menu panel" ref={ref}>
      <p>Start over? Your current investigation will be erased.</p>
      <button onClick={back}>Keep my progress</button>
      <button onClick={() => emit('game:new')}>Erase and start over</button>
    </div>
  );
}
function Sheet({ back, children }: { back: () => void; children: React.ReactNode }) {
  const ref = useMenuKeys<HTMLDivElement>();
  return <div className="menu panel" ref={ref}>{children}<button onClick={back}>Back</button></div>;
}

export function Caption() {
  const text = useGame((s) => s.caption);
  return (
    <div className="cinema" onClick={() => emit('intro:next')}>
      <div className="caption" aria-live="polite">{text && <p key={text}>{text}</p>}</div>
      <button className="skip" onClick={(e) => { e.stopPropagation(); emit('intro:skip'); }}>Skip <kbd>Esc</kbd></button>
    </div>
  );
}
