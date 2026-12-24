/** The inside of a case building. One scene serves every case: the layout and the behaviour come from src/challenges. */
import Phaser from 'phaser';
import { CHALLENGES } from '../challenges/registry.ts';
import type { Challenge } from '../challenges/types.ts';
import { CAST } from '../content/dialogue.ts';
import { roomById } from '../content/rooms.ts';
import { AREA_NAMES, type NpcId, type RoomId } from '../content/world.ts';
import { emit, on } from '../core/events.ts';
import { arrivedFlag } from '../core/progression.ts';
import { converse, getState, saveCase, setState, subscribe } from '../core/store.ts';
import { CollisionMap } from './collision.ts';
import { Explorer } from './Explorer.ts';
import { Npc } from './Npc.ts';
import { pixelScale } from './scale.ts';
import { footprint } from './solids.ts';
import { Walker } from './Walker.ts';

const CELL = 2, FADE = 260;
/** How many of the room's clues have been read. Every case keeps that list under the same name. */
const found = (saved: unknown): number => { const read = (saved as { read?: unknown } | undefined)?.read; return Array.isArray(read) ? read.length : 0; };

export class RoomScene extends Phaser.Scene {
  private room!: Challenge;
  private explorer!: Explorer;

  constructor() { super('room'); }
  init({ id }: { id: RoomId }): void { this.room = CHALLENGES[id]!; }

  create(): void {
    const { id, layout: l, arrival } = this.room;
    this.add.image(0, 0, `room-${id}`).setOrigin(0).setDepth(-10000);
    const map = new CollisionMap(this.walkable(), CELL, l.objects.filter((o) => o.solidW > 0).map(footprint));
    const player = new Walker(this, 'player', l.door.x, l.door.y - 4, 'up');
    this.explorer = new Explorer(this, player, [new Npc(this, { ...l.helper, id: l.helper.id as NpcId, wander: 0 })], map);
    const changing = this.furnish();
    this.collectTargets();
    this.air();

    const cam = this.cameras.main;
    cam.setBackgroundColor('#15132b');
    const fit = () => { cam.setZoom(pixelScale(this.scale.width, this.scale.height)); this.frame(); };
    fit();
    this.scale.on('resize', fit);
    cam.fadeIn(FADE, 21, 19, 43);

    const off = [on('room:exit', () => this.leave()), on('finale:play', () => this.leave('finale:start')), on('world:interact', () => this.explorer.current?.use()), subscribe(changing)];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { off.forEach((f) => f()); this.scale.off('resize', fit); });
    setState({ place: id, busy: false, area: null, nav: null });
    if (!getState().flags.has(arrivedFlag(id))) converse(arrival, [arrivedFlag(id)]);
  }
  override update(now: number, delta: number): void {
    this.explorer.update(now, Math.min(delta, 50), getState().mode === 'play');
    const x = Math.round(this.explorer.player.x), y = Math.round(this.explorer.player.y), was = getState().spot;
    if (was?.x !== x || was.y !== y) setState({ spot: { x, y } });
    this.frame();
  }

  private walkable(): string[] {
    const { w, h, floor: f } = this.room.layout;
    return Array.from({ length: h / CELL }, (_, y) => Array.from({ length: w / CELL }, (_, x) => {
      const X = x * CELL, Y = y * CELL;
      return X >= f.x && X < f.x + f.w && Y >= f.y && Y < f.y + f.h ? '.' : '#';
    }).join(''));
  }
  /** Stand everything in place. Returns a function that refreshes whatever can change. */
  private furnish(): () => void {
    const { id, layout, sprite } = this.room, live: (() => void)[] = [];
    for (const o of layout.objects) {
      const s = this.add.sprite(o.x, o.y - (o.lift ?? 0) + 1, 'atlas', o.sprite).setOrigin(0.5, 1).setDepth(o.lift ? layout.floor.y - 1 : o.y);
      const anim = o.sprite.replace(/-0$/, '');
      if (this.anims.exists(anim)) s.play(anim);
      if (sprite) live.push(() => {
        const f = sprite(o.id, getState().cases[id]);
        if (!f) return;
        const moving = f.replace(/-0$/, '');
        if (this.anims.exists(moving)) { if (s.anims.getName() !== moving) s.play(moving); }
        else if (s.frame.name !== f) { s.stop(); s.setFrame(f); }
      });
    }
    const all = () => live.forEach((f) => f());
    all();
    return all;
  }
  private collectTargets(): void {
    const { id, layout: l } = this.room, { targets, npcs, player } = this.explorer, used = new Set<string>();
    const helper = npcs[0]!;
    targets.push({
      get x() { return helper.x; }, get y() { return helper.y; }, reach: 25, top: 36, mark: 'talk', hint: () => 'pip-look',
      prompt: () => ({ verb: 'Talk to', label: CAST[helper.id]!.name }),
      use: () => { helper.faceTowards(player.x, player.y); emit('sound', 'talk'); converse(this.room.helper(getState().cases[id])); },
    });
    for (const o of l.objects) {
      if (!o.verb) continue;
      targets.push({
        x: o.x, y: o.y - o.solidH / 2, reach: o.reach ?? 26, top: (o.top ?? 30) + (o.lift ?? 0) - o.solidH / 2, mark: 'look',
        hint: () => (used.has(o.id) ? 'pip-look' : 'pip-new'), prompt: () => ({ verb: o.verb!, label: o.label! }),
        use: () => {
          used.add(o.id);
          const now = getState().cases[id], did = this.room.use(o.id, now);
          // Something new for the case sounds different from another look at the furniture.
          emit('sound', found(did.saved) > found(now) ? 'evidence' : did.panel ? 'open' : 'inspect');
          if (did.saved !== undefined) saveCase(id, did.saved);
          if (did.panel) setState({ panel: did.panel, prompt: null });
          else converse(did.talk);
        },
      });
    }
    targets.push({ x: l.door.x, y: l.door.y, reach: 18, top: 34, mark: 'look', hint: () => 'door-open', prompt: () => ({ verb: 'Leave for', label: AREA_NAMES[roomById(id).area] }), use: () => this.leave() });
  }
  private leave(then: 'room:left' | 'finale:start' = 'room:left'): void {
    if (getState().busy) return;
    emit('sound', 'door');
    setState({ busy: true, prompt: null });
    const cam = this.cameras.main;
    cam.fadeOut(FADE, 21, 19, 43);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => { emit(then); this.scene.stop(); });
  }
  /** Rooms sit in the middle of the screen, and scroll only when the screen is too small for them. */
  private frame(): void {
    const cam = this.cameras.main, { w, h } = this.room.layout, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom, { x, y } = this.explorer.player;
    const centre = (at: number, size: number, view: number) => (size + 16 <= view ? size / 2 : Phaser.Math.Clamp(at, view / 2 - 8, size + 8 - view / 2));
    cam.centerOn(centre(x, w, vw), centre(y - 14, h, vh));
  }
  private air(): void {
    const { glows, falling } = this.room.layout;
    for (const g of glows) {
      const s = this.add.image(g.x, g.y, 'atlas', 'glow').setTint(g.tint).setScale(g.scale).setAlpha(g.alpha).setDepth(80000).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: s, alpha: g.alpha * 0.6, duration: 1200 + Math.random() * 900, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    }
    if (!falling) return;
    this.time.addEvent({ delay: falling.every, loop: true, callback: () => {
      const s = this.add.image(falling.x + (Math.random() - 0.5) * falling.spread, falling.from, 'atlas', falling.sprite).setDepth(falling.to);
      this.tweens.add({ targets: s, x: s.x + (Math.random() - 0.5) * 34, duration: 1100, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: s, y: falling.to + Math.random() * 14, duration: 1100, onComplete: () => this.tweens.add({ targets: s, alpha: 0, delay: 1500, duration: 400, onComplete: () => s.destroy() }) });
    } });
  }
}
