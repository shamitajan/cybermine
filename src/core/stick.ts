/** The walking stick on a touch screen: how a thumb's drag becomes a direction. */
export interface Lean { x: number; y: number; run: boolean }
export const UPRIGHT: Lean = { x: 0, y: 0, run: false };

/** A resting thumb is never quite still, so small movements are ignored. */
const DEAD = 0.22;
/** Pulling past the rim means hurry. */
const RUN = 1.3;

/** Walking has one speed, so only the direction of the drag matters, and whether it went past the rim. */
export function lean(dx: number, dy: number, radius: number): Lean {
  const d = Math.hypot(dx, dy);
  return d < radius * DEAD ? UPRIGHT : { x: dx / d, y: dy / d, run: d > radius * RUN };
}
