/** Pieces every case's screens share. */
import type { ReactNode } from 'react';
import type { Outcome } from '../../challenges/types.ts';
import type { SoundName } from '../../core/events.ts';
import { setState } from '../../core/store.ts';
import { useMenuKeys } from '../hooks.ts';

export const leave = () => setState({ panel: null });

/** Something found in the room and read where it is. */
export function Paper({ title, foot, children }: { title: string; foot: string; children: ReactNode }) {
  const ref = useMenuKeys<HTMLElement>();
  return <section className="paper panel" role="dialog" aria-label={title} ref={ref}><h2>{title}</h2>{children}<p className="foot">{foot}</p><button className="row" onClick={leave}>Step back</button></section>;
}

export type Note = Pick<Outcome<unknown>, 'ok' | 'title' | 'text' | 'points'>;
/** How an answer sounds: right, wrong, or only not yet. `calm` is for a step that is neither. */
export const verdict = (o: Note, calm: SoundName = 'select'): SoundName => (o.ok ? (o.points > 0 ? 'correct' : calm) : o.points < 0 ? 'wrong' : 'refuse');
/** What the player has just been told, along the bottom of an instrument. */
export function StatusNote({ note, idle }: { note: Note | null; idle: string }) {
  return (
    <div className={`note ${note ? (note.ok ? 'ok' : 'no') : ''}`} role="status" key={note ? note.title + note.text : 'none'}>
      {note ? <><b>{note.title}{note.points !== 0 && <i>{note.points > 0 ? `+${note.points}` : note.points}</i>}</b> {note.text}</> : idle}
    </div>
  );
}
