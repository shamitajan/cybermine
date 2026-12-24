/** Everything that makes the island feel alive but never affects play. */
import Phaser from 'phaser';
import world from '../generated/world.json' with { type: 'json' };
import { BUILDINGS, DECOR, WORLD_W, biomeAt, type BiomeId } from '../content/world.ts';

const at = (id: string) => BUILDINGS.find((b) => b.id === id)!;
const PETALS: Partial<Record<BiomeId, number[]>> = { amber: [0xefc256, 0xdd5447, 0xe0a63e], silkmarsh: [0xf9b6c4, 0xe98bac], cipherwood: [0xa884dc, 0x8af0d0] };

export class Ambience {
  private readonly scene: Phaser.Scene;
  private readonly foam: Phaser.GameObjects.Image[];
  private readonly heart: Phaser.GameObjects.Image;
  private eye!: Phaser.GameObjects.Image;
  /** True once LODE is safe: the red goes out of the island. */
  private calm = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.foam = [0, 1, 2].map((i) => scene.add.image(0, 0, `foam-${i}`).setOrigin(0).setDepth(-9990).setVisible(i === 0));
    this.heart = this.glow(640, 492, 0x8af0d0, 2, 0.34);
    this.lights();
    this.weather();
    this.wildlife();
  }

  settle(calm: boolean): void {
    if (calm === this.calm) return;
    this.calm = calm;
    this.heart.setTint(0x8af0d0);
    this.eye.setTint(calm ? 0x8af0d0 : 0xe23d74);
  }
  private glow(x: number, y: number, tint: number, scale: number, alpha: number): Phaser.GameObjects.Image {
    const g = this.scene.add.image(x, y, 'atlas', 'glow').setTint(tint).setScale(scale).setAlpha(alpha).setDepth(80000).setBlendMode(Phaser.BlendModes.ADD);
    this.scene.tweens.add({ targets: g, alpha: alpha * 0.55, duration: 1300 + Math.random() * 700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    return g;
  }
  private lights(): void {
    for (const d of DECOR) {
      if (d.sprite === 'lamp') this.glow(d.x, d.y - 31, 0xffd35c, 0.8, 0.4);
      if (d.sprite === 'lantern') this.glow(d.x + 4, d.y - 22, 0xff7d92, 0.8, 0.45);
      if (d.sprite === 'cluster') this.glow(d.x, d.y - 14, 0xe23d74, 0.9, 0.35);
    }
    const v = at('vault'), n = at('network'), i = at('inbox');
    this.eye = this.glow(v.x, v.y - 42, 0xe23d74, 1.5, 0.6);
    const beacon = this.glow(n.x + 50, n.y - 142, 0xe23d74, 0.5, 1);
    this.scene.time.addEvent({ delay: 700, loop: true, callback: () => beacon.setVisible(!beacon.visible) });
    this.scene.time.addEvent({ delay: 620, loop: true, callback: () => {
      const s = this.scene.add.sprite(i.x + 26, i.y - 104, 'atlas', 'smoke-0').setDepth(i.y + 1).play('smoke');
      this.scene.tweens.add({ targets: s, y: s.y - 26, x: s.x + 9, alpha: 0, duration: 1700, onComplete: () => s.destroy() });
    } });
    // The Heartstone stutters red: the breach is still inside it.
    this.scene.time.addEvent({ delay: 3400, loop: true, callback: () => {
      if (this.calm) return;
      this.heart.setTint(0xe23d74);
      this.scene.time.delayedCall(160, () => this.heart.setTint(0x8af0d0));
      this.scene.time.delayedCall(260, () => { if (!this.calm) this.heart.setTint(0xe23d74); });
      this.scene.time.delayedCall(330, () => this.heart.setTint(0x8af0d0));
    } });
  }
  private weather(): void {
    for (let i = 0; i < 5; i++) {
      const c = this.scene.add.image(Math.random() * WORLD_W, 120 + i * 180, 'atlas', 'cloud').setDepth(85000);
      const drift = () => { const left = (WORLD_W + 120 - c.x) * 95; this.scene.tweens.add({ targets: c, x: WORLD_W + 120, duration: left, onComplete: () => { c.x = -120; c.y = 80 + Math.random() * 800; drift(); } }); };
      drift();
    }
    let f = 0;
    this.scene.time.addEvent({ delay: 420, loop: true, callback: () => { f = (f + 1) % 4; const k = [0, 1, 2, 1][f]; this.foam.forEach((img, i) => img.setVisible(i === k)); } });
    this.scene.time.addEvent({ delay: 170, loop: true, callback: () => {
      const g = Phaser.Utils.Array.GetRandom(world.glints), s = this.scene.add.sprite(g[0]!, g[1]!, 'atlas', 'glint-0').setDepth(-9980).play('glint');
      s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    } });
    this.scene.time.addEvent({ delay: 210, loop: true, callback: () => {
      const v = this.scene.cameras.main.worldView, x = v.x + Math.random() * v.width, y = v.y + Math.random() * v.height, tints = PETALS[biomeAt(x, y)];
      if (!tints) return;
      const p = this.scene.add.image(x, y - 20, 'atlas', 'petal').setTint(Phaser.Utils.Array.GetRandom(tints)).setDepth(70000);
      this.scene.tweens.add({ targets: p, y: y + 34, duration: 2600, onComplete: () => p.destroy() });
      this.scene.tweens.add({ targets: p, x: x + 16, duration: 650, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    } });
    this.scene.time.addEvent({ delay: 380, loop: true, callback: () => {
      const s = this.scene.add.image(626 + Math.random() * 28, 520 - Math.random() * 40, 'atlas', 'spark').setDepth(70000);
      this.scene.tweens.add({ targets: s, y: s.y - 18, alpha: 0, duration: 900, onComplete: () => s.destroy() });
    } });
  }
  private wildlife(): void {
    const homes: [number, number, string][] = [[440, 590, 'a'], [210, 560, 'b'], [560, 660, 'a'], [300, 730, 'b'], [830, 700, 'a'], [470, 470, 'b']];
    for (const [x, y, k] of homes) {
      const b = this.scene.add.sprite(x, y, 'atlas', `butterfly-${k}-0`).setDepth(70001).play(`butterfly-${k}`);
      const flit = () => { this.scene.tweens.add({ targets: b, x: x + Phaser.Math.Between(-46, 46), y: y + Phaser.Math.Between(-30, 30), duration: Phaser.Math.Between(1100, 2400), ease: 'Sine.easeInOut', onComplete: flit }); };
      flit();
    }
    for (const [x, y] of [[980, 890], [120, 640]] as const) this.scene.tweens.add({ targets: this.scene.add.sprite(x, y, 'atlas', 'gull-0').setDepth(86000).play('gull'), x: x + 150, y: y - 30, duration: 9000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}
