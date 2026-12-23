import { useEffect, useRef, useSyncExternalStore } from 'react';
import { on } from '../core/events.ts';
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
/** Lets arrow keys and WASD move between the buttons of a menu, and focuses the first. */
export function useMenuKeys<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const buttons = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    buttons()[0]?.focus();
    return on('ui:move', (dir) => {
      const all = buttons(), i = all.indexOf(document.activeElement as HTMLButtonElement);
      all[(i + (dir === 'down' ? 1 : -1) + all.length) % all.length]?.focus();
    });
  }, []);
  return ref;
}
