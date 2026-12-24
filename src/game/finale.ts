/** The victory cinematic: the opening, undone. */
import type Phaser from 'phaser';
import { BUILDINGS, OBJECTS, type BuildingId } from '../content/world.ts';
import { emit, on } from '../core/events.ts';
import { setState } from '../core/store.ts';
import type { Npc } from './Npc.ts';
import type { Walker } from './Walker.ts';

const at = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)!;
/** Where everyone stands around the Heartstone, with room in front for the player. */
const CIRCLE: Record<string, [number, number]> = { chief: [596, 512], pip: [570, 530], quill: [684, 512], silka: [708, 530], patch: [578, 556], wren: [704, 554], bolt: [606, 573], juno: [677, 572], fen: [549, 545], dot: [619, 592], byte: [659, 585] };
const HERO = { x: 640, y: 574 };
const CONFETTI = [0xffd35c, 0x8af0d0, 0xf9b6c4, 0xa884dc, 0xf58563];

export function playFinale(scene: Phaser.Scene, player: Walker, npcs: Npc[], done: () => void): void {
  const cam = scene.cameras.main, heart = OBJECTS.find((o) => o.id === 'crystal')!;
  const night = scene.add.rectangle(-400, -400, 2200, 1900, 0x15132b, 0.55).setOrigin(0).setDepth(90000);
  const extras: Phaser.GameObjects.GameObject[] = [night];
  let beat = -1, timer: Phaser.Time.TimerEvent | null = null, party: Phaser.Time.TimerEvent | null = null, over = false;

  const ring = (x: number, y: number, size: number, tint = 0x8af0d0) => {
    const g = scene.add.image(x, y, 'atlas', 'glow').setTint(tint).setScale(0.6).setDepth(90001).setBlendMode('ADD');
    extras.push(g);
    scene.tweens.add({ targets: g, scale: size, alpha: 0, duration: 1500, ease: 'Quad.easeOut' });
  };
  /** The lock that slammed shut in the opening lifts off again. */
  const unlock = (id: BuildingId, delay: number) => scene.time.delayedCall(delay, () => {
    if (over) return;
    const b = at(id), m = scene.add.image(b.x, b.y - 34, 'atlas', 'mark-lock').setDepth(90002).setScale(3);
    extras.push(m);
    scene.tweens.add({ targets: m, y: b.y - 40, duration: 90, yoyo: true, repeat: 2, onComplete: () => {
      if (over) return;
      m.setFrame('mark-open'); emit('sound', 'stamp'); ring(b.x, b.y - 34, 3);
      scene.tweens.add({ targets: m, y: b.y - 96, alpha: 0, duration: 900, delay: 350, ease: 'Quad.easeIn' });
    } });
  });
  const hop = (sprite: Phaser.GameObjects.Sprite, delay: number) => scene.tweens.add({ targets: sprite, y: sprite.y - 7, duration: 170, yoyo: true, repeat: -1, repeatDelay: 420, delay, ease: 'Quad.easeOut' });
  const confetti = () => {
    const v = cam.worldView, s = scene.add.image(v.x + Math.random() * v.width, v.y - 6, 'atlas', 'petal').setTint(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!).setDepth(90003);
    extras.push(s);
    scene.tweens.add({ targets: s, y: v.y + v.height + 10, x: s.x + (Math.random() - 0.5) * 90, angle: 360, duration: 2600 + Math.random() * 1500, onComplete: () => s.destroy() });
  };
  const gather = () => {
    for (const n of npcs) { const [x, y] = CIRCLE[n.id]!; n.x = x; n.y = y; n.faceTowards(heart.x, heart.y); n.stand(); }
    player.x = HERO.x; player.y = HERO.y; player.face('up'); player.stand();
  };
  const beats: { text: string; hold: number; run: () => void }[] = [
    { text: 'LODE shut drawer six by itself. Then, for the first time that night, it asked before it did anything else.', hold: 5600, run: () => { cam.centerOn(640, 190); ring(640, 164, 6); emit('sound', 'discover'); scene.time.delayedCall(2600, () => { if (!over && beat === 0) unlock('vault', 0); }); } },
    { text: 'One after another, five more doors unlocked themselves from the inside.', hold: 7000, run: () => { cam.pan(290, 440, 1100, 'Sine.easeInOut', true); unlock('inbox', 1200); unlock('cipher', 1900); scene.time.delayedCall(3000, () => { if (!over && beat === 1) cam.pan(1012, 450, 1400, 'Sine.easeInOut', true); }); unlock('network', 4600); unlock('evidence', 5300); scene.time.delayedCall(6100, () => { if (!over && beat === 1) cam.pan(400, 740, 800, 'Sine.easeInOut', true); }); unlock('web', 6200); } },
    { text: 'The Heartstone steadied. Every key was where it should be. Not one had left the island.', hold: 5200, run: () => { gather(); cam.pan(640, 500, 1100, 'Sine.easeInOut', true); scene.tweens.add({ targets: night, fillAlpha: 0, duration: 2600 }); for (const d of [1100, 2000, 2900]) scene.time.delayedCall(d, () => { if (!over) { ring(heart.x, 492, 7); emit('sound', 'select'); } }); } },
    { text: 'They had one investigator left to call. They called the right one.', hold: 5600, run: () => { cam.pan(640, 540, 700, 'Sine.easeInOut', true); player.face('down'); player.stand(); for (const n of npcs) { n.faceTowards(player.x, player.y); n.stand(); hop(n.sprite, Math.random() * 500); } emit('sound', 'solve'); party = scene.time.addEvent({ delay: 45, loop: true, callback: confetti }); } },
    { text: 'One last line was left in the log. “well played, junior.” The chief crossed out “junior”.', hold: 5600, run: () => { /* The party goes on behind the words. */ } },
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
    timer?.remove(); party?.remove();
    offNext(); offSkip();
    cam.panEffect.reset();
    for (const n of npcs) scene.tweens.killTweensOf(n.sprite);
    for (const e of extras) { scene.tweens.killTweensOf(e); e.destroy(); }
    gather();
    player.face('down'); player.stand();
    setState({ caption: null });
    done();
  };
  const offNext = on('intro:next', next), offSkip = on('intro:skip', finish);
  cam.resetFX();
  cam.fadeIn(500, 21, 19, 43);
  next();
}
