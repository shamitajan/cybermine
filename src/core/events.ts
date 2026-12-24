/** Typed event bus: the only channel between the Phaser world and the React interface. */
import type { RoomId } from '../content/world.ts';

export interface Events {
  /** The interact key was pressed while the interface has focus. */
  'ui:action': undefined;
  'ui:move': 'up' | 'down';
  /** The interact key was pressed while the world has focus. */
  'world:interact': undefined;
  'game:new': undefined;
  'game:continue': undefined;
  'game:title': undefined;
  /** The player began, or went back to, the case behind the door they are at. */
  'room:enter': RoomId;
  /** The player asked to leave a building from the pause menu. */
  'room:exit': undefined;
  /** The player has walked back out. */
  'room:left': undefined;
  'intro:next': undefined;
  'intro:skip': undefined;
  /** The last case is closed: leave the building and play the victory. */
  'finale:play': undefined;
  /** The room has faded out, so the island can take over. */
  'finale:start': undefined;
  'sound': SoundName;
}
export type SoundName =
  | 'step' | 'run' | 'floor' | 'talk' | 'purr' | 'voice' | 'inspect' | 'knock' | 'door' | 'locked'
  | 'move' | 'press' | 'blip' | 'select' | 'open' | 'page' | 'unfold' | 'fold' | 'pin' | 'pause' | 'resume'
  | 'evidence' | 'stamp' | 'correct' | 'wrong' | 'refuse' | 'hint'
  | 'achievement' | 'unlock' | 'solve' | 'triumph' | 'breach' | 'slam' | 'release' | 'heart' | 'cheer';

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
