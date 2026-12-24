/** What walking around has in common on the island and indoors: the player, the people, and what can be reached. */
import Phaser from 'phaser';
import { emit } from '../core/events.ts';
import { intent } from '../core/input.ts';
import { getState, setState, worldHasFocus, type Prompt } from '../core/store.ts';
import { overlaps, type CollisionMap } from './collision.ts';
import type { Npc } from './Npc.ts';
import type { Walker } from './Walker.ts';

const WALK = 88, RUN = 138;
/** How close before something hints that it can be examined. */
const NOTICE = 84;

export interface Target {
  x: number;
  y: number;
  /** How close the player must stand. */
  reach: number;
  /** Height of the thing, so markers clear it. */
  top: number;
  mark: 'talk' | 'look';
  /** Frame for the small hint shown nearby, or null for none. */
  hint: () => string | null;
  prompt: () => Prompt;
  use: () => void;
}

export class Explorer {
  readonly player: Walker;
  readonly npcs: Npc[];
  readonly map: CollisionMap;
  readonly targets: Target[] = [];
  current: Target | null = null;
  /** The last direction walked, for the compass. */
  heading = { x: 0, y: -1 };
  private readonly marker: Phaser.GameObjects.Image;
  private readonly hints: Phaser.GameObjects.Image[] = [];
  private readonly scene: Phaser.Scene;
  private stride = 0;

  constructor(scene: Phaser.Scene, player: Walker, npcs: Npc[], map: CollisionMap) {
    this.scene = scene; this.player = player; this.npcs = npcs; this.map = map;
    this.marker = scene.add.image(0, 0, 'atlas', 'mark-talk').setDepth(95000).setVisible(false);
  }
  update(now: number, dt: number, playing: boolean): void {
    const boxes = this.npcs.map((n) => n.feet);
    this.npcs.forEach((n, i) => n.update(now, dt, this.map, [...boxes.filter((_, k) => k !== i), this.player.feet], playing && !worldHasFocus()));
    if (!playing) { this.hide(); return; }
    this.drive(now, dt);
    this.look(now);
  }
  hide(): void {
    this.marker.setVisible(false);
    for (const h of this.hints) h.setVisible(false);
    this.current = null;
  }
  private drive(now: number, dt: number): void {
    const go = intent();
    if (!go.x && !go.y) { this.player.stand(now); return; }
    this.heading = { x: go.x, y: go.y };
    const step = ((go.run ? RUN : WALK) * dt) / 1000;
    // Someone who has walked into us must never trap us, so ignore anyone already overlapping.
    const people = this.npcs.map((n) => n.feet).filter((f) => !overlaps(f, this.player.feet));
    const moved = this.player.walk(this.map, go.x * step, go.y * step, people, go.run ? 1.5 : 1);
    this.stride -= moved;
    if (this.stride <= 0 && moved > 0) { this.stride = 22; emit('sound', go.run ? 'run' : 'step'); }
  }
  /** Find what the player could interact with: close by, preferring what they face. */
  private look(now: number): void {
    const p = this.player, f = p.facing, bob = Math.floor(now / 300) % 2;
    const fx = f === 'left' ? -1 : f === 'right' ? 1 : 0, fy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
    let best: Target | null = null, score = Infinity, used = 0;
    if (worldHasFocus()) for (const t of this.targets) {
      const dx = t.x - p.x, dy = t.y - (p.y - 3), d = Math.hypot(dx, dy);
      if (d > NOTICE) continue;
      if (d <= t.reach) { const s = d - ((dx * fx + dy * fy) / (d || 1)) * 12; if (s < score) { score = s; best = t; } }
    }
    if (worldHasFocus()) for (const t of this.targets) {
      const frame = t === best || Math.hypot(t.x - p.x, t.y - p.y) > NOTICE ? null : t.hint();
      if (!frame) continue;
      const h = (this.hints[used++] ??= this.scene.add.image(0, 0, 'atlas', frame).setDepth(94900));
      h.setVisible(true).setFrame(frame).setPosition(Math.round(t.x), Math.round(t.y - t.top - 4 - bob));
    }
    for (let i = used; i < this.hints.length; i++) this.hints[i]!.setVisible(false);
    // The prompt may have been cleared by a window that opened and closed between two frames.
    if (best !== this.current || (best && !getState().prompt)) { this.current = best; setState({ prompt: best ? best.prompt() : null }); }
    this.marker.setVisible(!!best);
    if (best) this.marker.setPosition(Math.round(best.x), Math.round(best.y - best.top - 8 - bob)).setFrame(`mark-${best.mark}`);
  }
}
