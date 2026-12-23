import { INK, type Ramp } from './palette.ts';

const cache = new Map<string, [number, number, number]>();
export function rgb(hex: string): [number, number, number] {
  let v = cache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = [n >> 16, (n >> 8) & 255, n & 255];
    cache.set(hex, v);
  }
  return v;
}

/** Deterministic random stream, so a rebuild always gives identical art. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x: number, y: number, s = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in 0..1. */
export function noise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export class Canvas {
  readonly w: number;
  readonly h: number;
  readonly d: Uint8Array;
  constructor(w: number, h: number) {
    this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4);
  }
  px(x: number, y: number, hex: string, a = 255): void {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, c = rgb(hex), d = this.d;
    if (a === 255 || d[i + 3] === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a; return; }
    for (let k = 0; k < 3; k++) d[i + k] = Math.round((c[k]! * a + d[i + k]! * (255 - a)) / 255);
  }
  alpha(x: number, y: number): number {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]!;
  }
  clear(x: number, y: number): void {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y * this.w + x) * 4 + 3] = 0;
  }
  rect(x: number, y: number, w: number, h: number, hex: string, a = 255): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, hex, a);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, hex: string, a = 255): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1) this.px(x, y, hex, a);
  }
  line(x0: number, y0: number, x1: number, y1: number, hex: string, a = 255): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, hex, a);
  }
  poly(pts: [number, number][], hex: string): void {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i]!, [bx, by] = pts[(i + 1) % pts.length]!;
        if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]!); x <= Math.round(xs[i + 1]!); x++) this.px(x, y, hex);
    }
  }
  /** Draw from rows of characters; '.' and ' ' are transparent. */
  sprite(x: number, y: number, rows: string[], key: Record<string, string>, flip = false): void {
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      const c = key[ch];
      if (c) this.px(x + (flip ? r.length - 1 - i : i), y + j, c);
    }));
  }
  blit(src: Canvas, x: number, y: number, flip = false): void {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const s = (j * src.w + (flip ? src.w - 1 - i : i)) * 4, a = src.d[s + 3]!;
      if (!a) continue;
      const X = x + i, Y = y + j;
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const t = (Y * this.w + X) * 4, d = this.d;
      const back = d[t + 3]!;
      if (a === 255 || !back) { d.set(src.d.subarray(s, s + 4), t); continue; }
      for (let k = 0; k < 3; k++) d[t + k] = Math.round((src.d[s + k]! * a + d[t + k]! * (255 - a)) / 255);
      d[t + 3] = Math.max(a, back);
    }
  }
  /** Add a one-pixel outline around everything opaque. */
  outline(hex: string = INK): this {
    const hit: [number, number][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.alpha(x, y)) continue;
      if (this.alpha(x - 1, y) === 255 || this.alpha(x + 1, y) === 255 || this.alpha(x, y - 1) === 255 || this.alpha(x, y + 1) === 255) hit.push([x, y]);
    }
    for (const [x, y] of hit) this.px(x, y, hex);
    return this;
  }
  /** A leafy or rocky ball shaded from the top left with ragged bands. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, seed = 0, rough = 0.22): void {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, n = noise(x / 3, y / 3, seed) - 0.5;
      const dist = Math.hypot(nx, ny) + n * rough;
      if (dist > 1) continue;
      const lit = -nx * 0.45 - ny * 0.75 + n * 0.8;
      this.px(x, y, r[lit > 0.62 ? 4 : lit > 0.22 ? 3 : lit > -0.2 ? 2 : lit > -0.6 ? 1 : 0]);
    }
  }
}
