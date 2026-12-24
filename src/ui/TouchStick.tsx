import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { setStick } from '../core/input.ts';
import { UPRIGHT, lean } from '../core/stick.ts';

/** Walking by touch. The stick rests in the corner, and jumps to wherever the thumb comes down. */
export function TouchStick() {
  const ring = useRef<HTMLElement>(null), finger = useRef<number | null>(null);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null), [knob, setKnob] = useState({ x: 0, y: 0 });
  // A conversation or a window can open mid-step and take the stick away. The player must stop with it.
  useEffect(() => () => setStick(UPRIGHT), []);

  const down = (e: PointerEvent<HTMLElement>) => {
    if (finger.current !== null || e.pointerType === 'mouse') return;
    // The browser itself keeps sending a finger's moves to whatever it first touched.
    finger.current = e.pointerId;
    setFrom({ x: e.clientX, y: e.clientY });
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== finger.current || !from) return;
    const r = ring.current!.offsetWidth / 2, dx = e.clientX - from.x, dy = e.clientY - from.y, d = Math.hypot(dx, dy), reach = Math.min(1, r / (d || 1));
    setStick(lean(dx, dy, r));
    setKnob({ x: dx * reach, y: dy * reach });
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== finger.current) return;
    finger.current = null;
    setStick(UPRIGHT); setFrom(null); setKnob({ x: 0, y: 0 });
  };
  return (
    <div className="walkpad" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      <i className={`stick ${from ? 'held' : ''}`} ref={ring} style={from ? { left: from.x, top: from.y } : undefined}><i style={{ translate: `${knob.x}px ${knob.y}px` }} /></i>
    </div>
  );
}
