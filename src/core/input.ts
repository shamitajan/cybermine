/** Keyboard and touch handling. Decides whether a key belongs to the world or the interface. */
import { emit } from './events.ts';
import { UPRIGHT, type Lean } from './stick.ts';
import { getState, moveTopicCursor, setState, worldHasFocus, type Overlay } from './store.ts';

const DIRS: Record<string, 'up' | 'down' | 'left' | 'right'> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const held = new Set<string>();
let stick: Lean = UPRIGHT;
export const setStick = (to: Lean): void => { stick = to; };

export interface Intent { x: number; y: number; run: boolean }
/** Where the player wants to go right now, already normalised for diagonals. */
export function intent(): Intent {
  if (!worldHasFocus()) return { x: 0, y: 0, run: false };
  if (stick.x || stick.y) return stick;
  let x = 0, y = 0;
  const on = new Set([...held].map((k) => DIRS[k]));
  if (on.has('left')) x--; if (on.has('right')) x++;
  if (on.has('up')) y--; if (on.has('down')) y++;
  if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y, run: held.has('ShiftLeft') || held.has('ShiftRight') };
}

function action(): void {
  const s = getState();
  if (s.mode === 'intro') emit('intro:next');
  else if (s.mode === 'play') emit(worldHasFocus() ? 'world:interact' : 'ui:action');
}
function escape(): void {
  const s = getState();
  if (s.mode === 'intro') emit('intro:skip');
  else if (s.mode !== 'play') return;
  else if (s.overlay) setState({ overlay: null });
  else if (s.room) setState({ room: null });
  else if (s.panel) setState({ panel: null });
  else if (s.epilogue) setState({ epilogue: false });
  else if (!s.dialogue && !s.closing) setState({ overlay: 'menu' });
}
/** Open a window, or close it if it is already open. Never interrupts a conversation or an instrument. */
function toggle(overlay: NonNullable<Overlay>): void {
  if (worldHasFocus()) setState({ overlay });
  else if (getState().overlay) setState({ overlay: getState().overlay === overlay ? null : overlay });
}

function down(e: KeyboardEvent): void {
  // Typing an answer must never walk the player or open a window.
  // A slider is not typing: up and down leave it for the next setting, and left and right stay with it.
  const slider = e.target instanceof HTMLInputElement && e.target.type === 'range';
  if (slider && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return;
  if (slider && DIRS[e.code]) e.preventDefault();
  if (e.target instanceof HTMLInputElement && !slider) { if (e.code === 'Escape') e.target.blur(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  setTouch(false);
  const dir = DIRS[e.code], onButton = e.target instanceof HTMLButtonElement;
  if (dir || e.code.startsWith('Shift')) held.add(e.code);
  if (dir) {
    if (e.code.startsWith('Arrow')) e.preventDefault();
    if (dir === 'up' || dir === 'down') {
      if (getState().dialogue) moveTopicCursor(dir === 'up' ? -1 : 1);
      else if (!worldHasFocus() && !e.repeat) emit('ui:move', dir);
    }
    return;
  }
  if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
  if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
    // Let a focused menu button handle its own Enter and Space.
    if (onButton && e.code !== 'KeyE' && !getState().dialogue && !worldHasFocus()) return;
    e.preventDefault();
    action();
  } else if (e.code === 'Escape') escape();
  else if (e.code === 'KeyM') toggle('map');
  else if (e.code === 'KeyC') toggle('casefile');
}

/** Touch controls follow whatever the player used last, so a laptop with a touch screen, or a tablet with a keyboard, always shows the right ones. */
const setTouch = (touch: boolean): void => { if (getState().touch !== touch) setState({ touch }); };

export function listenForInput(): void {
  window.addEventListener('keydown', down);
  // macOS never reports a key released while Command is down, so forget them all or the player walks on alone.
  window.addEventListener('keyup', (e) => { if (e.key === 'Meta') held.clear(); else held.delete(e.code); });
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) held.clear(); });
  setTouch(matchMedia('(hover: none) and (pointer: coarse)').matches);
  // Changing over moves some buttons, so wait until this press has landed on the one it was meant for.
  window.addEventListener('pointerdown', (e) => { const touch = e.pointerType !== 'mouse'; if (touch !== getState().touch) setTimeout(setTouch, 300, touch); }, true);
}
