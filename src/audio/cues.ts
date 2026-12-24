/** What should be heard, worked out from the state of the game. Pure, so it can be tested without a speaker. */
import type { SoundName } from '../core/events.ts';
import { solvedFlag } from '../core/progression.ts';
import type { GameState } from '../core/store.ts';
import type { TrackName } from './tracks.ts';

type Scene = Pick<GameState, 'mode' | 'place' | 'overlay' | 'flags' | 'closing' | 'epilogue' | 'muted' | 'dialogue'>;

/** The piece for this moment, or null for silence. */
export function trackFor(s: Scene): TrackName | null {
  if (s.muted || s.mode === 'loading') return null;
  if (s.mode === 'title') return 'title';
  // The opening and the victory share a mode. Only one of them comes after the last case.
  if (s.mode === 'intro') return s.flags.has(solvedFlag('vault')) ? 'ending' : 'title';
  if (s.overlay === 'menu') return null;
  if (s.epilogue) return 'ending';
  // The last fanfare has the room to itself.
  if (s.closing?.id === 'vault') return null;
  return s.place === 'island' ? 'overworld' : s.place;
}
/** True while the piece is only paused, or left for a while, and should carry on from where it was. */
export const keepsPlace = (was: Scene, now: Scene): boolean => now.mode === 'play' && was.mode === 'play' && (now.overlay === 'menu' || now.muted || was.place === 'island');

/** Music steps back while there is something to read or to celebrate. */
export function duck(s: Scene): number {
  if (s.closing) return 0.3;
  if (s.overlay === 'map' || s.overlay === 'casefile') return 0.55;
  return s.dialogue ? 0.7 : 1;
}

/** Windows that open and close by key, by button or by touch all sound the same, because only the change matters. */
export function windowSound(was: Scene, now: Scene): SoundName | null {
  if (was.overlay === now.overlay || now.mode !== 'play' || was.mode !== 'play') return null;
  if (now.overlay === 'menu') return was.overlay === null ? 'pause' : 'press';
  if (now.overlay === 'map') return 'unfold';
  if (now.overlay === 'casefile') return 'page';
  if (now.overlay === 'sound') return 'press';
  return was.overlay === 'map' ? 'fold' : was.overlay === 'casefile' ? 'page' : 'resume';
}

/** Volume settings run from 0 to 10. Ears hear loudness in ratios, so half way on the slider is a quarter of the signal. */
export const gainOf = (level: number): number => (level / 10) ** 2;
