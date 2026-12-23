import Phaser from 'phaser';
import { slide, type Box, type CollisionMap } from './collision.ts';
import { FEET, feetAt } from './solids.ts';

export type Facing = 'down' | 'up' | 'left' | 'right';

/** Anyone who can stand, turn and walk. The logical position is kept unrounded; the sprite is drawn on whole pixels. */
export class Walker {
  readonly id: string;
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  facing: Facing;
  private blinkAt = 0;

  constructor(scene: Phaser.Scene, id: string, x: number, y: number, facing: Facing) {
    this.id = id; this.x = x; this.y = y; this.facing = facing;
    this.shadow = scene.add.image(x, y, 'atlas', 'shadow-s').setDepth(-9000);
    this.sprite = scene.add.sprite(x, y, 'atlas', `${id}-down-0`).setOrigin(0.5, 33 / 34);
    this.stand();
  }
  private view(): string { return this.facing === 'left' || this.facing === 'right' ? 'side' : this.facing; }
  get feet(): Box { return feetAt(this.x, this.y); }

  face(facing: Facing): void { this.facing = facing; }
  faceTowards(x: number, y: number): void {
    const dx = x - this.x, dy = y - this.y;
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }
  /** Returns the distance actually covered. */
  walk(map: CollisionMap, dx: number, dy: number, others: readonly Box[], rate = 1): number {
    if (Math.abs(dx) >= Math.abs(dy) + 0.01) this.facing = dx < 0 ? 'left' : 'right';
    else if (dy) this.facing = dy < 0 ? 'up' : 'down';
    const from = this.feet, to = slide(map, from, dx, dy, others);
    const moved = Math.hypot(to.x - from.x, to.y - from.y);
    this.x = to.x + FEET.w / 2; this.y = to.y + FEET.h;
    this.sprite.setFlipX(this.facing === 'left');
    this.sprite.anims.play(`${this.id}-${this.view()}`, true);
    this.sprite.anims.timeScale = rate;
    this.place();
    return moved;
  }
  stand(now = 0): void {
    this.sprite.anims.stop();
    this.sprite.setFlipX(this.facing === 'left');
    const blinking = this.facing === 'down' && now > this.blinkAt && this.sprite.texture.has(`${this.id}-blink`);
    this.sprite.setFrame(blinking ? `${this.id}-blink` : `${this.id}-${this.view()}-0`);
    if (now > this.blinkAt + 130) this.blinkAt = now + Phaser.Math.Between(1800, 5200);
    this.place();
  }
  place(): void {
    const x = Math.round(this.x), y = Math.round(this.y);
    this.sprite.setPosition(x, y).setDepth(y);
    this.shadow.setPosition(x, y - 1);
  }
}
