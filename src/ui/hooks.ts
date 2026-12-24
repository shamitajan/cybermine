import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { emit, on } from '../core/events.ts';
import { getState, subscribe, type GameState } from '../core/store.ts';

export function useGame<T>(select: (s: GameState) => T): T {
  return useSyncExternalStore(subscribe, () => select(getState()));
}
export const asset = (path: string): string => `${import.meta.env.BASE_URL}assets/${path}`;

/** Runs when the interact key is pressed while the interface has focus. */
export function useAction(fn: () => void): void {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => on('ui:action', () => ref.current()), []);
}
/** Lets arrow keys and WASD move between the buttons of a menu, or scroll a page with only one, and the interact key press them. Focuses the first, without scrolling down to it when it is the only one. */
export function useMenuKeys<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const buttons = () => [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input[type=range]') ?? [])];
    (ref.current?.querySelector<HTMLElement>('[data-first]') ?? buttons()[0])?.focus({ preventScroll: buttons().length === 1 });
    const offs = [
      on('ui:move', (dir) => {
        const all = buttons();
        if (all.length === 1) { all[0]!.focus({ preventScroll: true }); ref.current?.scrollBy({ top: dir === 'down' ? 120 : -120 }); return; }
        const i = all.indexOf(document.activeElement as HTMLElement);
        emit('sound', 'move');
        all[(i + (dir === 'down' ? 1 : -1) + all.length) % all.length]?.focus();
      }),
      on('ui:action', () => { const el = document.activeElement; if (el instanceof HTMLButtonElement && ref.current?.contains(el)) el.click(); }),
    ];
    return () => offs.forEach((f) => f());
  }, []);
  return ref;
}
/** Keeps showing the last value for a moment after it becomes null, so a window can animate shut. */
export function useLeaving<T>(value: T | null, ms = 170): { shown: T | null; leaving: boolean } {
  const [last, setLast] = useState(value);
  useEffect(() => {
    if (value !== null) { setLast(value); return; }
    const t = setTimeout(() => setLast(null), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return { shown: value ?? last, leaving: value === null && last !== null };
}
