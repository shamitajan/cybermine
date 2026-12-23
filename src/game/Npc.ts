import Phaser from 'phaser';
import type { NpcPlacement } from '../content/world.ts';
import type { Box, CollisionMap } from './collision.ts';
import { Walker } from './Walker.ts';

const STROLL = 26;

/** A resident. Those with a wander radius stroll around their home spot. */
export class Npc extends Walker {
  readonly home: NpcPlacement;
  private target: { x: number; y: number } | null = null;
  private waitUntil = 0;

  constructor(scene: Phaser.Scene, home: NpcPlacement) {
    super(scene, home.id, home.x, home.y, home.facing);
    this.home = home;
  }
  update(now: number, dt: number, map: CollisionMap, others: readonly Box[], paused: boolean): void {
    const { wander } = this.home;
    if (paused || !wander || (!this.target && now < this.waitUntil)) { this.stand(now); return; }
    if (!this.target) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * wander;
      this.target = { x: this.home.x + Math.cos(a) * r, y: this.home.y + Math.sin(a) * r * 0.6 };
    }
    const dx = this.target.x - this.x, dy = this.target.y - this.y, d = Math.hypot(dx, dy), step = (STROLL * dt) / 1000;
    const moved = d > step ? this.walk(map, (dx / d) * step, (dy / d) * step, others, 0.7) : 0;
    if (d <= step || moved < step * 0.3) {
      this.target = null;
      this.waitUntil = now + Phaser.Math.Between(1200, 4200);
    }
  }
}
