import Phaser from 'phaser';
import { CHALLENGES } from '../challenges/registry.ts';
import { setState } from '../core/store.ts';
import { registerAnimations } from './animations.ts';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload(): void {
    this.load.setBaseURL(import.meta.env.BASE_URL);
    this.load.on('progress', (v: number) => setState({ loadProgress: v }));
    this.load.atlas('atlas', 'assets/atlas.png', 'assets/atlas.json');
    this.load.image('ground', 'assets/ground.png');
    for (const i of [0, 1, 2]) this.load.image(`foam-${i}`, `assets/foam-${i}.png`);
    for (const id of Object.keys(CHALLENGES)) this.load.image(`room-${id}`, `assets/room-${id}.png`);
  }
  create(): void {
    registerAnimations(this);
    this.scene.start('world');
  }
}
