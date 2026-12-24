import Phaser from 'phaser';
import world from '../generated/world.json' with { type: 'json' };
import { CAST, DOOR_LINES } from '../content/dialogue.ts';
import { ROOMS, roomById } from '../content/rooms.ts';
import { BUILDINGS, CELL, DECOR, NPCS, OBJECTS, PLAYER_START, WORLD_H, WORLD_W, biomeAt, type BuildingId, type RoomId } from '../content/world.ts';
import { emit, on } from '../core/events.ts';
import { buildingLabel, guideTo, placeOf, sector } from '../core/navigation.ts';
import { ENDING_SEEN, endingOwed, metFlag, objective, roomStatus, solvedFlag } from '../core/progression.ts';
import { converse, enterArea, getState, inspect, persist, quieten, raise, resetProgress, setState, subscribe, talkTo, worldHasFocus } from '../core/store.ts';
import { Ambience } from './ambience.ts';
import { overlaps, type CollisionMap } from './collision.ts';
import { playFinale } from './finale.ts';
import { Explorer } from './Explorer.ts';
import { playIntro } from './intro.ts';
import { Npc } from './Npc.ts';
import { RouteFinder } from './route.ts';
import { pixelScale } from './scale.ts';
import { POSTED, buildCollisionMap, feetAt } from './solids.ts';
import { Walker } from './Walker.ts';

const REACH = 25;
/** Screen rhythm for the compass and saving, in milliseconds. */
const NAV_EVERY = 100, SAVE_EVERY = 1000;
/** The guiding chevron stops once the goal is in plain sight, in pixels. */
const ARRIVED = 56;

interface Cover { img: Phaser.GameObjects.Sprite; halfW: number; top: number; base: number }

export class WorldScene extends Phaser.Scene {
  private explorer!: Explorer;
  private map!: CollisionMap;
  private routes!: RouteFinder;
  private aimedAt = '';
  private covers: Cover[] = [];
  private beacon!: Phaser.GameObjects.Image;
  private goalFlag!: Phaser.GameObjects.Image;
  private guide!: Phaser.GameObjects.Image;
  private seals = new Map<RoomId, Phaser.GameObjects.Image>();
  private ambience!: Ambience;
  private vault!: Phaser.GameObjects.Sprite;
  /** True while everyone stands where the victory put them. */
  private gathered = false;
  private sinceNav = 0;
  private sinceSave = 0;
  private tour = 0;

  constructor() { super('world'); }
  private get player(): Walker { return this.explorer.player; }

  create(): void {
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10000);
    this.map = buildCollisionMap();
    this.routes = new RouteFinder(this.map, WORLD_W, WORLD_H, CELL, POSTED);
    this.populate();
    this.ambience = new Ambience(this);

    const player = new Walker(this, 'player', PLAYER_START.x, PLAYER_START.y, PLAYER_START.facing);
    this.explorer = new Explorer(this, player, NPCS.map((n) => new Npc(this, n)), this.map);
    this.beacon = this.add.image(0, 0, 'atlas', 'mark-alert').setDepth(94999).setVisible(false);
    this.goalFlag = this.add.image(0, 0, 'atlas', 'goal-flag').setDepth(94998).setVisible(false);
    this.guide = this.add.image(0, 0, 'atlas', 'guide-0').setDepth(94990).setVisible(false);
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
      on('room:enter', (id) => this.goInside(id)),
      on('room:left', () => { this.scene.wake(); this.takeControl(); }),
      on('finale:start', () => this.celebrate()),
      on('world:interact', () => { if (this.scene.isActive()) this.explorer.current?.use(); }),
      subscribe(() => this.refreshSeals()),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => off.forEach((f) => f()));
    this.refreshSeals();
    this.showTitle();
  }

  // --- Building the scene -------------------------------------------------

  private standing(frame: string, x: number, y: number): Phaser.GameObjects.Sprite {
    return this.add.sprite(x, y + 1, 'atlas', frame).setOrigin(0.5, 1).setDepth(y);
  }
  private populate(): void {
    const cover = (img: Phaser.GameObjects.Sprite, base: number, trim: number) => this.covers.push({ img, halfW: img.width / 2 - trim, top: base - img.height + trim, base });
    for (const [name, x, y] of world.scenery as [string, number, number][]) {
      const animated = this.anims.exists(name);
      const s = this.standing(animated ? `${name}-0` : name, x, y);
      if (animated) { s.play({ key: name, startFrame: 0, delay: Math.random() * 1200 }); s.setDepth(name.startsWith('flower') || name.startsWith('tuft') ? y - 6 : y); }
      if (name.startsWith('tree')) cover(s, y, 4);
    }
    for (const b of BUILDINGS) { const s = this.standing(`building-${b.id}`, b.x, b.y); if (b.id === 'vault') this.vault = s; cover(s, b.y, 6); }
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
    const { flags } = getState();
    for (const [id, img] of this.seals) { const st = roomStatus(id, flags); img.setFrame(st === 'locked' ? 'mark-lock' : 'mark-open').setVisible(st !== 'solved'); }
    const safe = flags.has(solvedFlag('vault'));
    this.vault.setFrame(safe ? 'building-vault-well' : 'building-vault');
    this.ambience.settle(safe);
  }
  private collectTargets(): void {
    const fresh = (flag: string) => (getState().flags.has(flag) ? null : 'pip-new');
    const { targets, npcs } = this.explorer;
    for (const n of npcs) {
      const cast = CAST[n.id]!;
      targets.push({
        get x() { return n.x; }, get y() { return n.y; }, reach: REACH, top: n.id === 'byte' ? 24 : 36, mark: 'talk',
        // The mission's own people already carry a larger marker.
        hint: () => (this.beacon.visible && Math.abs(this.beacon.x - n.x) < 2 ? null : fresh(metFlag(n.id)) ?? 'pip-look'),
        prompt: () => ({ verb: n.id === 'byte' ? 'Pet' : 'Talk to', label: cast.name }),
        use: () => { n.faceTowards(this.player.x, this.player.y); emit('sound', n.id === 'byte' ? 'purr' : 'talk'); talkTo(n.id); },
      });
    }
    const names: Record<string, [string, string]> = { crystal: ['Examine', 'the Heartstone'], mailbox: ['Check', 'the mailbox'], runestone: ['Study', 'the runestone'], loom: ['Look at', 'the loom'], boat: ['Look at', 'the boat'] };
    for (const o of OBJECTS) {
      const [verb, label] = names[o.id] ?? (o.id.startsWith('sign') ? ['Read', 'the sign'] : ['Use', 'the terminal']);
      const wide = o.id === 'crystal' ? 16 : o.id === 'boat' ? 24 : 0;
      targets.push({
        x: o.x, y: o.y - o.solidH / 2, reach: REACH - 3 + wide, top: o.id === 'crystal' || o.id === 'boat' ? 66 : o.id.startsWith('sign') ? 26 : 36, mark: 'look',
        hint: () => fresh(`seen:${o.id}`) ?? 'pip-look', prompt: () => ({ verb, label }), use: () => { emit('sound', o.id.startsWith('terminal') ? 'breach' : 'inspect'); inspect(o.id); },
      });
    }
    for (const b of BUILDINGS) {
      const safe = () => getState().flags.has(solvedFlag('vault')), status = () => (b.id === 'hq' ? (safe() ? 'open' : 'locked') : roomStatus(b.id, getState().flags));
      targets.push({
        x: b.x, y: b.y + 4, reach: 26, top: b.id === 'vault' ? 34 : 60, mark: 'look',
        hint: () => `door-${status()}`,
        prompt: () => ({ verb: b.id === 'hq' && safe() ? 'Look into' : status() === 'locked' ? 'Try the door:' : status() === 'solved' ? 'Go back into' : 'Enter', label: buildingLabel(b.id) }), use: () => this.knock(b.id),
      });
    }
  }

  // --- Modes --------------------------------------------------------------

  private showTitle(): void {
    if (this.scene.isSleeping()) { this.scene.stop('room'); this.scene.wake(); }
    this.tour = 0;
    this.cameras.main.stopFollow().resetFX();
    this.explorer.hide();
    this.beacon.setVisible(false); this.goalFlag.setVisible(false); this.guide.setVisible(false);
    this.movePlayer(PLAYER_START.x, PLAYER_START.y);
    quieten();
    setState({ mode: 'title', place: 'island' });
  }
  private startNew(): void {
    resetProgress();
    setState({ mode: 'intro' });
    this.movePlayer(PLAYER_START.x, PLAYER_START.y);
    playIntro(this, () => { raise('arrived'); this.takeControl(); });
  }
  private celebrate(): void {
    const { npcs, player } = this.explorer;
    this.scene.wake();
    this.beacon.setVisible(false); this.goalFlag.setVisible(false); this.guide.setVisible(false);
    this.cameras.main.stopFollow();
    setState({ mode: 'intro', place: 'island', busy: false });
    this.gathered = true;
    playFinale(this, player, npcs, () => {
      this.gathered = false;
      for (const n of npcs) { n.x = n.home.x; n.y = n.home.y; n.face(n.home.facing); n.stand(); }
      raise(ENDING_SEEN);
      this.takeControl();
      setState({ epilogue: true });
    });
  }
  private resume(): void {
    const p = getState().position;
    if (p && !this.map.blocked(feetAt(p.x, p.y))) this.movePlayer(p.x, p.y);
    if (endingOwed(getState().flags)) this.celebrate(); else this.takeControl();
  }
  private movePlayer(x: number, y: number): void {
    this.player.x = x; this.player.y = y; this.player.face(PLAYER_START.facing); this.player.stand();
    this.explorer.heading = { x: 0, y: -1 };
  }
  private takeControl(): void {
    // A returning player may land on someone who strolls. Step people home first.
    for (const n of this.explorer.npcs) if (overlaps(n.feet, this.player.feet)) { n.x = n.home.x; n.y = n.home.y; n.place(); }
    const cam = this.cameras.main;
    cam.fadeIn(350, 21, 19, 43);
    cam.startFollow(this.player.sprite, true, 0.14, 0.14, 0, 14);
    cam.centerOn(this.player.x, this.player.y);
    this.aimedAt = '';
    this.sinceNav = NAV_EVERY;
    setState({ mode: 'play', place: 'island', busy: false, position: { x: Math.round(this.player.x), y: Math.round(this.player.y) } });
  }

  // --- Every frame --------------------------------------------------------

  override update(now: number, delta: number): void {
    const dt = Math.min(delta, 50), playing = getState().mode === 'play';
    if (getState().mode === 'title') {
      this.tour += dt / 26000;
      const a = this.tour * Math.PI * 2 + 1.9;
      this.cameras.main.centerOn(640 + Math.cos(a) * 270, 520 + Math.sin(a) * 190);
    }
    if (this.gathered) { this.explorer.hide(); return; }
    this.explorer.update(now, dt, playing);
    if (!playing) return;
    this.fadeCovers();
    enterArea(biomeAt(this.player.x, this.player.y));
    this.sinceNav += delta; this.sinceSave += delta;
    if (this.sinceNav >= NAV_EVERY) { this.sinceNav = 0; this.navigate(); }
    this.showWay(now);
    if (this.sinceSave >= SAVE_EVERY) { this.sinceSave = 0; persist(); }
  }
  /** Work out the compass reading, and publish it only when it changes. */
  private navigate(): void {
    const { player, heading } = this.explorer, s = getState();
    const x = Math.round(player.x), y = Math.round(player.y);
    if (x !== s.position?.x || y !== s.position?.y) setState({ position: { x, y } });
    const goal = guideTo(s.destination, s.flags, player);
    const key = goal ? `${goal.x},${goal.y}` : '';
    if (key !== this.aimedAt) { this.aimedAt = key; if (goal) this.routes.aim(goal.x, goal.y); }
    const way = goal ? this.routes.from(player.x, player.y) : null;
    const nav = { heading: sector(heading.x, heading.y, 8), bearing: way ? sector(way.dx, way.dy, 16) : null, paces: way ? Math.round(way.distance / 16) : 0, label: goal?.label ?? '' };
    const old = s.nav;
    if (!old || old.heading !== nav.heading || old.bearing !== nav.bearing || old.paces !== nav.paces || old.label !== nav.label) setState({ nav });
  }
  /** Markers in the world: who to see, where the chosen destination is, and which way to walk. */
  private showWay(now: number): void {
    const { flags, destination, nav } = getState(), bob = Math.floor(now / 300) % 2, { player, npcs, current } = this.explorer, focus = worldHasFocus();
    const wanted = objective(flags).targets.flatMap((t) => ('npc' in t ? [t.npc as string] : []));
    const d = (n: Npc) => Math.hypot(n.x - player.x, n.y - player.y);
    const near = npcs.filter((n) => wanted.includes(n.id)).sort((a, b) => d(a) - d(b))[0];
    this.beacon.setVisible(focus && !!near && !(current && current.x === near.x && current.y === near.y));
    if (near) this.beacon.setPosition(Math.round(near.x), Math.round(near.y - 44 - bob));

    const doors = destination ? [destination] : objective(flags).targets.flatMap((t) => ('building' in t ? [t.building] : []));
    this.goalFlag.setVisible(focus && !!doors[0]);
    if (doors[0]) { const p = placeOf(doors[0]); this.goalFlag.setPosition(p.x + 22, p.y - (doors[0] === 'vault' ? 24 : 48) - bob); }

    const show = focus && !!nav && nav.bearing !== null && nav.paces * 16 > ARRIVED;
    this.guide.setVisible(show);
    if (show) { const a = (nav.bearing! * Math.PI) / 8, r = 27 + bob; this.guide.setFrame(`guide-${nav.bearing}`).setPosition(Math.round(player.x + Math.sin(a) * r), Math.round(player.y - 14 - Math.cos(a) * r)); }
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

  // --- Doors --------------------------------------------------------------

  private knock(id: BuildingId): void {
    if (id === 'hq') { const open = getState().flags.has(solvedFlag('vault')); emit('sound', open ? 'inspect' : 'locked'); converse([{ lines: [{ who: 'note', text: open ? DOOR_LINES.hqOpen : DOOR_LINES.hq }] }]); return; }
    const opens = roomStatus(id, getState().flags) !== 'locked' && roomById(id).built;
    emit('sound', opens ? 'knock' : 'locked');
    if (!opens) this.cameras.main.shake(140, 0.0025);
    setState({ room: id, prompt: null });
  }
  /** The island sleeps, exactly as it was, while the player is in a building. */
  private goInside(id: RoomId): void {
    emit('sound', 'door');
    setState({ room: null, prompt: null, busy: true });
    persist();
    const cam = this.cameras.main;
    cam.fadeOut(260, 21, 19, 43);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => { this.explorer.hide(); this.scene.launch('room', { id }); this.scene.sleep(); });
  }
}
