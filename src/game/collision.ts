/** Collision against the painted island (a coarse grid) and solid boxes. No engine imports. */
export interface Box { x: number; y: number; w: number; h: number }
export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const BUCKET = 64;

export class CollisionMap {
  private readonly rows: string[];
  private readonly cell: number;
  private readonly buckets = new Map<string, Box[]>();

  constructor(rows: string[], cell: number, boxes: Box[] = []) {
    this.rows = rows;
    this.cell = cell;
    for (const b of boxes) this.add(b);
  }
  add(b: Box): void {
    for (const k of this.keys(b)) { const list = this.buckets.get(k); if (list) list.push(b); else this.buckets.set(k, [b]); }
  }
  private keys(b: Box): string[] {
    const out: string[] = [];
    for (let y = Math.floor(b.y / BUCKET); y <= Math.floor((b.y + b.h) / BUCKET); y++) for (let x = Math.floor(b.x / BUCKET); x <= Math.floor((b.x + b.w) / BUCKET); x++) out.push(`${x},${y}`);
    return out;
  }
  blocked(b: Box, extra: readonly Box[] = []): boolean {
    const c = this.cell, e = 1e-6;
    for (let y = Math.floor(b.y / c); y <= Math.floor((b.y + b.h - e) / c); y++) for (let x = Math.floor(b.x / c); x <= Math.floor((b.x + b.w - e) / c); x++) {
      if ((this.rows[y]?.[x] ?? '#') === '#') return true;
    }
    for (const k of this.keys(b)) if (this.buckets.get(k)?.some((o) => overlaps(b, o))) return true;
    return extra.some((o) => overlaps(b, o));
  }
}

/** How far, in pixels, a mover is nudged sideways to slip round a corner. */
const CORNER = 6;

/** Move a box, sliding along whatever it meets. Returns the new top-left corner. */
export function slide(map: CollisionMap, box: Box, dx: number, dy: number, extra: readonly Box[] = []): { x: number; y: number } {
  let { x, y } = box;
  const free = (nx: number, ny: number) => !map.blocked({ x: nx, y: ny, w: box.w, h: box.h }, extra);
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
  const sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    const okX = sx !== 0 && free(x + sx, y);
    if (okX) x += sx;
    const okY = sy !== 0 && free(x, y + sy);
    if (okY) y += sy;
    // Pushing straight at a corner: ease round it rather than sticking.
    if (sx && !okX && !dy) { const s = side((o) => free(x + sx, y + o) && free(x, y + Math.sign(o))); if (s) y += s * ease(Math.abs(sx), (d) => free(x, y + s * d)); }
    if (sy && !okY && !dx) { const s = side((o) => free(x + o, y + sy) && free(x + Math.sign(o), y)); if (s) x += s * ease(Math.abs(sy), (d) => free(x + s * d, y)); }
  }
  return { x, y };
}
/** Go no further sideways than there is room for. One pixel is known to be clear. */
const ease = (far: number, clear: (d: number) => boolean): number => (clear(far) ? far : Math.min(far, 1));
function side(test: (offset: number) => boolean): number {
  for (let o = 1; o <= CORNER; o++) { if (test(o)) return 1; if (test(-o)) return -1; }
  return 0;
}
