import Phaser from 'phaser';
import { setState } from '../core/store.ts';
import { BootScene } from './BootScene.ts';
import { pixelScale } from './scale.ts';
import { RoomScene } from './RoomScene.ts';
import { WorldScene } from './WorldScene.ts';

export function createGame(parent: HTMLElement): Phaser.Game {
  const fit = () => setState({ scale: pixelScale(window.innerWidth, window.innerHeight) });
  fit();
  window.addEventListener('resize', fit);
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#2b7fbd',
    pixelArt: true,
    roundPixels: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, gamepad: false },
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: [BootScene, WorldScene, RoomScene],
  });
}
