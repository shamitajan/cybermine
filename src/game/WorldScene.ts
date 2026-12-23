import Phaser from 'phaser';
import world from '../generated/world.json' with { type: 'json' };
import { ROOMS, roomById } from '../content/rooms.ts';
import { CAST, DOOR_LINES } from '../content/dialogue.ts';
import { BUILDINGS, DECOR, NPCS, OBJECTS, PLAYER_START, WORLD_H, WORLD_W, biomeAt, type BuildingId, type RoomId } from '../content/world.ts';
import { emit, on } from '../core/events.ts';
import { intent } from '../core/input.ts';
import { metFlag, objective, roomStatus } from '../core/progression.ts';
import { enterArea, getState, inspect, persist, raise, resetProgress, setState, subscribe, talkTo, worldHasFocus, type Prompt } from '../core/store.ts';
import { Ambience } from './ambience.ts';
import { overlaps, type CollisionMap } from './collision.ts';
import { playIntro } from './intro.ts';
import { Npc } from './Npc.ts';
import { pixelScale } from './scale.ts';
import { buildCollisionMap, feetAt } from './solids.ts';
import { Walker } from './Walker.ts';

const WALK = 88, RUN = 138;
const REACH = 25;

interface Target { x: number; y: number; reach: number; top: number; prompt: () => Prompt; use: () => void }
interface Cover { img: Phaser.GameObjects.Sprite; halfW: number; top: number; base: number }

export class WorldScene extends Phaser.Scene {
  private player!: Walker;
  private npcs: Npc[] = [];
  private map!: CollisionMap;
  private targets: Target[] = [];
  private covers: Cover[] = [];
  private current: Target | null = null;
  private marker!: Phaser.GameObjects.Image;
  private beacon!: Phaser.GameObjects.Image;
  private seals = new Map<RoomId, Phaser.GameObjects.Image>();
  private strideLeft = 0;
  private unsaved = 0;
  private tour = 0;

  constructor() { super('world'); }

  create(): void {
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10000);
    this.map = buildCollisionMap();
    this.populate();
    new Ambience(this);

    this.player = new Walker(this, 'player', PLAYER_START.x, PLAYER_START.y, PLAYER_START.facing);
    this.npcs = NPCS.map((n) => new Npc(this, n));
    this.marker = this.add.image(0, 0, 'atlas', 'mark-talk').setDepth(95000).setVisible(false);
    this.beacon = this.add.image(0, 0, 'atlas', 'mark-alert').setDepth(94999).setVisible(false);
    this.collectTargets();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    const fit = () => { cam.setZoom(pixelScale(this.scale.width, this.scale.height)); };
    fit();
    this.scale.on('resize', fit);

    const off = [
      on('game:new', () => this.startNew()),
      on('game:continue', () => this.resume()),
      on('game:title', () => this.showTitle()),
      on('world:interact', () => this.interact()),
      subscribe(() => this.refreshSeals()),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => off.forEach((f) => f()));
    this.refreshSeals();
    this.showTitle();
  }

  // --- Building the scene -------------------------------------------------

  private standing(frame: string, x: number, y: number): Phaser.GameObjects.Sprite {
    const s = this.add.sprite(x, y + 1, 'atlas', frame);
    return s.setOrigin(0.5, 1).setDepth(y);
  }
  private populate(): void {
    const cover = (img: Phaser.GameObjects.Sprite, base: number, trim: number) => this.covers.push({ img, halfW: img.width / 2 - trim, top: base - img.height + trim, base });
    for (const [name, x, y] of world.scenery as [string, number, number][]) {
      const animated = this.anims.exists(name);
      const s = this.standing(animated ? `${name}-0` : name, x, y);
      if (animated) { s.play({ key: name, startFrame: 0, delay: Math.random() * 1200 }); s.setDepth(name.startsWith('flower') || name.startsWith('tuft') ? y - 6 : y); }
      if (name.startsWith('tree')) cover(s, y, 4);
    }
    for (const b of BUILDINGS) cover(this.standing(`building-${b.id}`, b.x, b.y), b.y, 6);
    for (const d of DECOR) this.standing(d.sprite, d.x, d.y);
    for (const o of OBJECTS) {
      const s = this.standing(o.sprite, o.x, o.y + (o.id === 'crystal' ? 6 : 0)).setDepth(o.y);
      const anim = o.sprite.replace(/-0$/, '');
      if (this.anims.exists(anim)) s.play(anim);
      if (o.id === 'boat') this.tweens.add({ targets: s, y: s.y + 2, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    for (const r of ROOMS) {
      const b = BUILDINGS.find((e) => e.id === r.id)!;
      const seal = this.add.image(b.x, b.y - (r.id === 'vault' ? 14 : 40), 'atlas', 'mark-lock').setDepth(94000);
      this.tweens.add({ targets: seal, y: seal.y - 3, duration: 800, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [3] });
      this.seals.set(r.id, seal);
    }
  }
  private refreshSeals(): void {
    for (const [id, img] of this.seals) img.setFrame(roomStatus(id, getState().flags) === 'locked' ? 'mark-lock' : 'mark-open');
  }
  private collectTargets(): void {
    for (const n of this.npcs) {
      const cast = CAST[n.id]!;
      this.targets.push({
        get x() { return n.x; }, get y() { return n.y; }, reach: REACH, top: n.id === 'byte' ? 24 : 36,
        prompt: () => ({ verb: n.id === 'byte' ? 'Pet' : 'Talk to', label: cast.name }),
        use: () => { n.faceTowards(this.player.x, this.player.y); emit('sound', 'open'); talkTo(n.id); },
      });
    }
    const names: Record<string, [string, string]> = { crystal: ['Examine', 'the Heartstone'], mailbox: ['Check', 'the mailbox'], runestone: ['Study', 'the runestone'], loom: ['Look at', 'the loom'], boat: ['Look at', 'the boat'] };
    for (const o of OBJECTS) {
      const [verb, label] = names[o.id] ?? (o.id.startsWith('sign') ? ['Read', 'the sign'] : ['Use', 'the terminal']);
      const wide = o.id === 'crystal' ? 16 : o.id === 'boat' ? 24 : 0;
      this.targets.push({ x: o.x, y: o.y - o.solidH / 2, reach: REACH - 3 + wide, top: o.id === 'crystal' ? 66 : o.id === 'boat' ? 66 : 38, prompt: () => ({ verb, label }), use: () => { emit('sound', o.id.startsWith('terminal') ? 'breach' : 'open'); inspect(o.id); } });
    }
    for (const b of BUILDINGS) {
      const label = b.id === 'hq' ? 'Headquarters' : roomById(b.id).name;
      this.targets.push({ x: b.x, y: b.y + 4, reach: 20, top: b.id === 'vault' ? 34 : 60, prompt: () => ({ verb: 'Enter', label }), use: () => this.knock(b.id) });
    }
  }

  // --- Modes --------------------------------------------------------------

  private showTitle(): void {
    this.tour = 0;
    this.cameras.main.stopFollow();
    this.movePlayer(PLAYER_START.x, PLAYER_START.y);
    setState({ mode: 'title', overlay: null, dialogue: null, room: null, prompt: null, area: null });
  }
  private startNew(): void {
    resetProgress();
    setState({ mode: 'intro' });
    this.movePlayer(PLAYER_START.x, PLAYER_START.y);
    playIntro(this, () => { raise('arrived'); this.takeControl(); });
  }
  private resume(): void {
    const p = getState().position;
    if (p && !this.map.blocked(feetAt(p.x, p.y))) this.movePlayer(p.x, p.y);
    this.takeControl();
  }
  private movePlayer(x: number, y: number): void {
    this.player.x = x; this.player.y = y; this.player.face(PLAYER_START.facing); this.player.stand();
  }
  private takeControl(): void {
    // A returning player may land on someone who strolls. Step people home first.
    for (const n of this.npcs) if (overlaps(n.feet, this.player.feet)) { n.x = n.home.x; n.y = n.home.y; n.place(); }
    const cam = this.cameras.main;
    cam.fadeIn(350, 21, 19, 43);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14, 0, 14);
    cam.centerOn(this.player.x, this.player.y);
    setState({ mode: 'play' });
  }

  // --- Every frame --------------------------------------------------------

  override update(now: number, delta: number): void {
    const dt = Math.min(delta, 50), mode = getState().mode;
    if (mode === 'title') {
      this.tour += dt / 26000;
      const a = this.tour * Math.PI * 2 + 1.9;
      this.cameras.main.centerOn(640 + Math.cos(a) * 270, 520 + Math.sin(a) * 190);
    }
    const boxes = this.npcs.map((n) => n.feet);
    this.npcs.forEach((n, i) => n.update(now, dt, this.map, [...boxes.filter((_, k) => k !== i), this.player.feet], mode === 'play' && !worldHasFocus()));
    if (mode !== 'play') return;
    this.drive(now, dt);
    this.look(now);
    this.fadeCovers();
    enterArea(biomeAt(this.player.x, this.player.y));
  }
  private drive(now: number, dt: number): void {
    const go = intent();
    if (!go.x && !go.y) { this.player.stand(now); return; }
    const speed = go.run ? RUN : WALK, step = (speed * dt) / 1000;
    // Someone who has walked into us must never trap us, so ignore anyone already overlapping.
    const people = this.npcs.map((n) => n.feet).filter((f) => !overlaps(f, this.player.feet));
    const moved = this.player.walk(this.map, go.x * step, go.y * step, people, go.run ? 1.5 : 1);
    this.strideLeft -= moved;
    if (this.strideLeft <= 0 && moved > 0) { this.strideLeft = 22; emit('sound', 'step'); }
    this.unsaved += dt;
    if (this.unsaved > 1000) { this.unsaved = 0; setState({ position: { x: Math.round(this.player.x), y: Math.round(this.player.y) } }); persist(); }
  }
  /** Find what the player could interact with: close by, preferring what they face. */
  private look(now: number): void {
    let best: Target | null = null, score = Infinity;
    if (worldHasFocus()) {
      const p = this.player, f = p.facing;
      const fx = f === 'left' ? -1 : f === 'right' ? 1 : 0, fy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
      for (const t of this.targets) {
        const dx = t.x - p.x, dy = t.y - (p.y - 3), d = Math.hypot(dx, dy);
        if (d > t.reach) continue;
        const s = d - ((dx * fx + dy * fy) / (d || 1)) * 12;
        if (s < score) { score = s; best = t; }
      }
    }
    if (best !== this.current) { this.current = best; setState({ prompt: best ? best.prompt() : null }); }
    const bob = Math.floor(now / 300) % 2;
    this.marker.setVisible(!!best);
    if (best) this.marker.setPosition(Math.round(best.x), Math.round(best.y - best.top - 8 - bob)).setFrame(this.npcs.some((n) => n.x === best.x && n.y === best.y) ? 'mark-talk' : 'mark-look');
    this.pointAtObjective(bob, best);
  }
  private pointAtObjective(bob: number, best: Target | null): void {
    const { flags } = getState();
    const o = objective(flags).title;
    const who = o === 'Report for duty' || o === 'Report back' ? ['chief'] : o === 'Walk the crime scene' ? ROOMS.map((r) => r.keeper).filter((k) => !flags.has(metFlag(k))) : [];
    const near = this.npcs.filter((n) => (who as string[]).includes(n.id)).sort((a, b) => Math.hypot(a.x - this.player.x, a.y - this.player.y) - Math.hypot(b.x - this.player.x, b.y - this.player.y))[0];
    const show = !!near && worldHasFocus() && !(best && best.x === near.x && best.y === near.y);
    this.beacon.setVisible(show);
    if (near) this.beacon.setPosition(Math.round(near.x), Math.round(near.y - 44 - bob));
  }
  /** Let the player show through anything tall they walk behind. */
  private fadeCovers(): void {
    const { x, y } = this.player;
    for (const c of this.covers) {
      const hides = y < c.base && y - 14 > c.top && Math.abs(x - c.img.x) < c.halfW;
      const to = hides ? 0.5 : 1;
      if (c.img.alpha === to) continue;
      const a = Phaser.Math.Linear(c.img.alpha, to, 0.2);
      c.img.setAlpha(Math.abs(a - to) < 0.03 ? to : a);
    }
  }

  // --- Actions ------------------------------------------------------------

  private interact(): void { this.current?.use(); }
  private knock(id: BuildingId): void {
    if (id === 'hq') {
      emit('sound', 'locked');
      setState({ dialogue: { lines: [{ who: 'note', text: DOOR_LINES.hq }], index: 0, topics: [], asked: [], choosing: false, cursor: 0, pending: [] }, prompt: null });
      return;
    }
    const locked = roomStatus(id, getState().flags) === 'locked';
    emit('sound', locked ? 'locked' : 'discover');
    if (locked) this.cameras.main.shake(140, 0.0025);
    setState({ room: id, prompt: null });
  }
}
