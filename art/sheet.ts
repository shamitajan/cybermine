/** Developer aid: writes a contact sheet of sprites to the given path. */
import { writeFileSync } from 'node:fs';
import { Canvas } from './canvas.ts';
import { encodePng } from './png.ts';
export function sheet(path: string, items: Canvas[], width = 900, scale = 2, bg = '#63b557'): void {
  let x = 4, y = 4, rowH = 0; const at: [Canvas, number, number][] = [];
  for (const c of items) { if (x + c.w > width / scale) { x = 4; y += rowH + 4; rowH = 0; } at.push([c, x, y]); x += c.w + 4; rowH = Math.max(rowH, c.h); }
  const small = new Canvas(Math.floor(width / scale), y + rowH + 4); small.rect(0, 0, small.w, small.h, bg);
  for (const [c, X, Y] of at) small.blit(c, X, Y);
  const out = new Uint8Array(small.w * small.h * scale * scale * 4), W = small.w * scale;
  for (let j = 0; j < small.h * scale; j++) for (let i = 0; i < W; i++) { const s = (Math.floor(j / scale) * small.w + Math.floor(i / scale)) * 4; out.set(small.d.subarray(s, s + 4), (j * W + i) * 4); }
  writeFileSync(path, encodePng(W, small.h * scale, out));
}
