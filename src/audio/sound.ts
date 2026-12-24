/** The mixing desk: wakes the audio when the browser allows it, follows the game, and keeps the player's volume settings. */
import { emit, on, type SoundName } from '../core/events.ts';
import { getState, subscribe, type GameState } from '../core/store.ts';
import { duck, gainOf, keepsPlace, trackFor, windowSound } from './cues.ts';
import { FANFARES, LESSER, PITCH, lengthOf, playEffect } from './effects.ts';
import { Music } from './music.ts';
import { noises } from './synth.ts';

interface Desk { ctx: AudioContext; master: GainNode; music: GainNode; ducking: GainNode; effects: GainNode; meter: AnalyserNode; player: Music }
let ctx: AudioContext | null = null, desk: Desk | null = null;
/** Counts every effect asked for, so a button that already has a sound of its own is not given a second. */
let asked = 0;
/** The latest effects asked for, oldest first. Several can come in one moment. */
const recent: SoundName[] = [];
const lastPlayed = new Map<SoundName, number>();
let fanfareUntil = 0, lesser: { gain: GainNode; name: SoundName; until: number }[] = [];

/** Only once the audio is really running, so a browser that will not play it costs nothing. */
function build(c: AudioContext): Desk {
  const node = (to: AudioNode) => { const g = c.createGain(); g.connect(to); return g; };
  const limit = c.createDynamicsCompressor(), meter = c.createAnalyser();
  limit.threshold.value = -10; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.2;
  limit.connect(meter); meter.connect(c.destination);
  const master = node(limit), music = node(master), ducking = node(music), effects = node(master);
  return { ctx: c, master, music, ducking, effects, meter, player: new Music(c, ducking) };
}
const glide = (g: GainNode, to: number, time = 0.04) => g.gain.setTargetAtTime(to, g.context.currentTime, time);

function follow(s: GameState, was: GameState): void {
  const sound = windowSound(was, s);
  if (sound) emit('sound', sound);
  if (!desk) return;
  if (s.sound !== was.sound || s.muted !== was.muted) setLevels(desk, s);
  if (duck(s) !== duck(was)) glide(desk.ducking, duck(s), 0.12);
  const track = trackFor(s);
  if (track !== desk.player.playing) desk.player.change(track, keepsPlace(was, s));
}
function setLevels(d: Desk, { sound, muted }: GameState): void {
  glide(d.master, muted ? 0 : gainOf(sound.master)); glide(d.music, gainOf(sound.music)); glide(d.effects, gainOf(sound.effects));
}

function play(name: SoundName): void {
  asked++;
  if (recent.push(name) > 50) recent.shift();
  const s = getState();
  if (s.muted || !desk || desk.ctx.state !== 'running') return;
  const now = desk.ctx.currentTime;
  // The same sound twice in one moment is only louder.
  if (now - (lastPlayed.get(name) ?? -1) < 0.03) return;
  lastPlayed.set(name, now);
  let at = now, pitch = 1;
  lesser = lesser.filter((l) => l.until > now);
  if (FANFARES.has(name)) {
    // Closing a case earns several sounds at once. The fanfare plays alone, and a commendation waits its turn.
    fanfareUntil = now + lengthOf(name);
    const waiting = lesser.some((l) => l.name === 'achievement');
    for (const l of lesser) glide(l.gain, 0, 0.02);
    lesser = [];
    if (waiting) one(desk, 'achievement', fanfareUntil, 1);
  } else if (LESSER.has(name) && now < fanfareUntil) at = fanfareUntil;
  if (name === 'voice') pitch = (PITCH[s.dialogue?.lines[s.dialogue.index]?.who ?? ''] ?? 1) * (0.94 + Math.random() * 0.12);
  if (name === 'step' || name === 'run' || name === 'floor') pitch = 0.9 + Math.random() * 0.2;
  one(desk, name === 'step' || name === 'run' ? (s.place === 'island' ? name : 'floor') : name, at, pitch);
}
function one(d: Desk, name: SoundName, at: number, pitch: number): void {
  const gain = d.ctx.createGain(), until = at + lengthOf(name);
  gain.connect(d.effects);
  playEffect(d.ctx, gain, noises(d.ctx).hiss, name, at, pitch);
  if (LESSER.has(name)) lesser.push({ gain, name, until });
}

export function startAudio(): void {
  const awake = () => {
    if (ctx?.state !== 'running' || document.hidden) return;
    if (!desk) { desk = build(ctx); const s = getState(); setLevels(desk, s); desk.ducking.gain.value = duck(s); }
    const s = getState();
    desk.player.change(trackFor(s), true);
  };
  // Browsers only allow sound after the player has interacted with the page. With a mouse that means the press; with a finger it means the lift.
  const unlock = () => {
    if (!ctx) { ctx = new AudioContext(); ctx.onstatechange = awake; }
    // With no speakers this waits for ever, and Firefox calls that an error when the page closes. Silence is not a fault.
    if (ctx.state !== 'running') ctx.resume().then(awake).catch(() => {}); else awake();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(type, unlock);
  // A game in a tab nobody is looking at should be silent, and pick up where it was.
  document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).then(awake).catch(() => {}); });

  on('sound', play);
  let was = getState();
  subscribe(() => { const s = getState(), before = was; if (s === before) return; was = s; follow(s, before); });

  // Any button without a sound of its own still answers.
  let before = 0;
  window.addEventListener('click', () => { before = asked; }, true);
  window.addEventListener('click', (e) => { if (asked === before && e.target instanceof Element && e.target.closest('button, input[type=checkbox]')) emit('sound', 'press'); });
}

export interface AudioReport { state: AudioContextState | 'none'; /** The piece this moment calls for, whether or not the browser can play it. */ wanted: string | null; track: string | null; sounding: number; effects: number; /** The latest effects, oldest first. */ recent: SoundName[]; loudness: number; levels: { master: number; music: number; effects: number; duck: number } }
/** What can be heard right now, for the browser tests. */
export function audioReport(): AudioReport {
  let loudness = 0;
  if (desk) { const d = new Float32Array(desk.meter.fftSize); desk.meter.getFloatTimeDomainData(d); loudness = Math.sqrt(d.reduce((n, v) => n + v * v, 0) / d.length); }
  return {
    state: ctx?.state ?? 'none', wanted: trackFor(getState()), track: desk ? desk.player.playing : null, sounding: desk?.player.sounding ?? 0, effects: asked, recent: [...recent], loudness,
    levels: { master: desk?.master.gain.value ?? 0, music: desk?.music.gain.value ?? 0, effects: desk?.effects.gain.value ?? 0, duck: desk?.ducking.gain.value ?? 0 },
  };
}
