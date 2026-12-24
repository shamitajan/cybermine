import type Phaser from 'phaser';
import { NPCS } from '../content/world.ts';

export function registerAnimations(scene: Phaser.Scene): void {
  const make = (key: string, frames: string[], frameRate: number, repeat = -1) =>
    scene.anims.create({ key, frames: frames.map((frame) => ({ key: 'atlas', frame })), frameRate, repeat });
  for (const id of ['player', ...NPCS.map((n) => n.id)]) for (const d of ['down', 'up', 'side']) make(`${id}-${d}`, [1, 2, 3, 0].map((s) => `${id}-${d}-${s}`), 8);
  const names = scene.textures.get('atlas').getFrameNames();
  for (const n of names) if (/^(flower|tuft|reed)-.*0$/.test(n)) make(n.slice(0, -2), [n, n.replace(/0$/, '1')], 1.6);
  make('crystal', [0, 1, 2, 3].map((i) => `crystal-${i}`), 3);
  make('terminal', ['terminal-0', 'terminal-1'], 2);
  make('mailstation', ['mailstation-0', 'mailstation-1'], 2);
  make('candles', ['candles-0', 'candles-1'], 4);
  make('conveyor', [0, 1, 2, 3].map((i) => `conveyor-${i}`), 6);
  make('bigwheel', [0, 1, 2, 3].map((i) => `bigwheel-${i}`), 3);
  make('bookdesk', ['bookdesk-0', 'bookdesk-1'], 2);
  make('mendloom', ['mendloom-0', 'mendloom-1'], 2);
  for (const k of ['scopedesk', 'dishrack', 'callbox', 'mastbox', 'clockbench', 'memcase', 'urntrolley', 'lodesick', 'lodewell', 'ribbondesk', 'speakhorn', 'breachgrowth']) make(k, [`${k}-0`, `${k}-1`], 2);
  make('smoke', [0, 1, 2, 3].map((i) => `smoke-${i}`), 3, 0);
  make('glint', [0, 1, 2, 3].map((i) => `glint-${i}`), 4, 0);
  for (const k of ['a', 'b']) make(`butterfly-${k}`, [`butterfly-${k}-0`, `butterfly-${k}-1`], 9);
  make('gull', ['gull-0', 'gull-1'], 4);
}
