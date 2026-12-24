import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-15/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import './ui/styles.css';
import { audioReport, startAudio } from './audio/sound.ts';
import { listenForInput } from './core/input.ts';
import { getState } from './core/store.ts';
import { createGame } from './game/createGame.ts';
import { App } from './ui/App.tsx';

listenForInput();
startAudio();
createGame(document.getElementById('world')!);
createRoot(document.getElementById('ui')!).render(<StrictMode><App /></StrictMode>);

// Read-only window into the game for the browser tests.
Object.defineProperty(window, 'cybermine', { value: Object.freeze({ getState, audio: audioReport }) });
