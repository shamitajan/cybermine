/** The opening cinematic, played with the world camera. */
import type Phaser from 'phaser';
import { emit, on } from '../core/events.ts';
import { setState } from '../core/store.ts';
import { BUILDINGS, PLAYER_START } from '../content/world.ts';

const at = (id: string) => BUILDINGS.find((b) => b.id === id)!;

export function playIntro(scene: Phaser.Scene, done: () => void): void {
  const cam = scene.cameras.main;
  const night = scene.add.rectangle(-400, -400, 2200, 1900, 0x15132b, 0.62).setOrigin(0).setDepth(90000);
  const extras: Phaser.GameObjects.GameObject[] = [night];
  let beat = -1, timer: Phaser.Time.TimerEvent | null = null, over = false;

  const lock = (id: string, delay: number) => scene.time.delayedCall(delay, () => {
    if (over) return;
    const b = at(id), m = scene.add.image(b.x, b.y - 90, 'atlas', 'mark-lock').setDepth(90002).setScale(3).setAlpha(0);
    extras.push(m);
    scene.tweens.add({ targets: m, y: b.y - 34, alpha: 1, duration: 170, ease: 'Quad.easeIn', onComplete: () => { if (!over) { cam.shake(120, 0.004); emit('sound', 'slam'); } } });
  });
  const beats: { text: string; hold: number; run: () => void }[] = [
    { text: 'CYBERMINE Island. Every key and every identity here is sealed inside one crystal, the Heartstone.', hold: 5200, run: () => { cam.centerOn(640, 560); cam.pan(640, 440, 5000, 'Sine.easeInOut', true); } },
    { text: 'At 02:47, something got in.', hold: 3400, run: () => { cam.pan(640, 490, 500, 'Sine.easeInOut', true); cam.flash(260, 226, 61, 116); cam.shake(500, 0.006); emit('sound', 'breach');
      const g = scene.add.image(640, 492, 'atlas', 'glow').setTint(0xe23d74).setScale(1).setDepth(90001).setBlendMode('ADD'); extras.push(g); scene.tweens.add({ targets: g, scale: 5, alpha: 0.5, duration: 1500 }); } },
    { text: 'One after another, six buildings locked themselves from the inside.', hold: 5600, run: () => { cam.pan(290, 470, 900, 'Sine.easeInOut', true); lock('inbox', 1000); scene.time.delayedCall(2300, () => { if (!over && beat === 2) cam.pan(1012, 460, 1300, 'Sine.easeInOut', true); }); lock('evidence', 3700); lock('network', 4100); } },
    { text: 'The intruder left only a name: CAVE-IN.', hold: 4200, run: () => { cam.pan(640, 180, 900, 'Sine.easeInOut', true); lock('vault', 1100); } },
    { text: 'By morning, CYBERMINE had one investigator left to call. You.', hold: 4600, run: () => { cam.pan(PLAYER_START.x, PLAYER_START.y - 40, 2200, 'Sine.easeInOut', true); scene.tweens.add({ targets: night, fillAlpha: 0, duration: 3400 }); } },
  ];
  const next = () => {
    timer?.remove();
    beat++;
    const b = beats[beat];
    if (!b) { finish(); return; }
    setState({ caption: b.text });
    b.run();
    timer = scene.time.delayedCall(b.hold, next);
  };
  const finish = () => {
    if (over) return;
    over = true;
    timer?.remove();
    offNext(); offSkip();
    cam.panEffect.reset();
    for (const e of extras) { scene.tweens.killTweensOf(e); e.destroy(); }
    setState({ caption: null });
    done();
  };
  const offNext = on('intro:next', next), offSkip = on('intro:skip', finish);
  next();
}
