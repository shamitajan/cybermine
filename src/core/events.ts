/** Typed event bus: the only channel between the Phaser world and the React interface. */
export interface Events {
  /** The interact key was pressed while the interface has focus. */
  'ui:action': undefined;
  'ui:move': 'up' | 'down';
  /** The interact key was pressed while the world has focus. */
  'world:interact': undefined;
  'game:new': undefined;
  'game:continue': undefined;
  'game:title': undefined;
  'intro:next': undefined;
  'intro:skip': undefined;
  'sound': SoundName;
}
export type SoundName = 'step' | 'blip' | 'select' | 'open' | 'locked' | 'discover' | 'breach' | 'slam';

type Handler<T> = (payload: T) => void;
const handlers = new Map<keyof Events, Set<Handler<never>>>();

export function on<K extends keyof Events>(name: K, fn: Handler<Events[K]>): () => void {
  let set = handlers.get(name);
  if (!set) handlers.set(name, (set = new Set()));
  set.add(fn as Handler<never>);
  return () => { set.delete(fn as Handler<never>); };
}

export function emit<K extends keyof Events>(name: K, ...args: Events[K] extends undefined ? [] : [Events[K]]): void {
  for (const fn of [...(handlers.get(name) ?? [])]) (fn as Handler<unknown>)(args[0]);
}
