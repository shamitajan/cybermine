/** Walking directions. Floods the island outward from a goal, so any position can ask "which way, how far?". */
import { overlaps, type Box, type CollisionMap } from './collision.ts';
import { feetAt } from './solids.ts';

const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const;
/** How many cells ahead to aim, so directions flow round corners rather than twitch at each cell. */
const LOOKAHEAD = 7;

export class RouteFinder {
  private readonly cols: number;
  private readonly rows: number;
  private readonly cell: number;
  private readonly open: Uint8Array;
  /** Whether someone could stand at a point. */
  private readonly fits: (x: number, y: number) => boolean;
  private dist: Float64Array | null = null;
  private goal = { x: 0, y: 0 };

  constructor(map: CollisionMap, w: number, h: number, cell: number, people: readonly Box[] = []) {
    this.cell = cell; this.cols = Math.floor(w / cell); this.rows = Math.floor(h / cell);
    this.open = new Uint8Array(this.cols * this.rows);
    this.fits = (x, y) => { const feet = feetAt(x, y); return !map.blocked(feet) && !people.some((b) => overlaps(b, feet)); };
    for (let i = 0; i < this.open.length; i++) { const p = this.centre(i); this.open[i] = this.fits(p.x, p.y) ? 1 : 0; }
  }
  private centre(i: number): { x: number; y: number } { return { x: ((i % this.cols) + 0.5) * this.cell, y: (Math.floor(i / this.cols) + 0.9) * this.cell }; }
  /** The nearest cell to a point that will do. */
  private near(x: number, y: number, will: (i: number) => boolean): number {
    let best = -1, d = Infinity;
    const cx = Math.floor(x / this.cell), cy = Math.floor((y - 1) / this.cell);
    for (let r = 0; r < 8 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const X = cx + i, Y = cy + j;
      if (X < 0 || Y < 0 || X >= this.cols || Y >= this.rows || !will(Y * this.cols + X)) continue;
      const p = this.centre(Y * this.cols + X), e = Math.hypot(p.x - x, p.y - y);
      if (e < d) { d = e; best = Y * this.cols + X; }
    }
    return best;
  }
  private around(i: number): [number, number][] {
    const x = i % this.cols, y = Math.floor(i / this.cols), out: [number, number][] = [];
    for (const [dx, dy, cost] of STEPS) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= this.cols || Y >= this.rows || !this.open[Y * this.cols + X]) continue;
      if (dx && dy && (!this.open[y * this.cols + X] || !this.open[Y * this.cols + x])) continue;
      out.push([Y * this.cols + X, cost]);
    }
    return out;
  }
  private sees(x: number, y: number, to: { x: number; y: number }): boolean {
    const n = Math.ceil(Math.hypot(to.x - x, to.y - y) / 3);
    for (let k = 1; k <= n; k++) if (!this.fits(x + ((to.x - x) * k) / n, y + ((to.y - y) * k) / n)) return false;
    return true;
  }
  aim(x: number, y: number): void {
    this.goal = { x, y };
    const dist = new Float64Array(this.open.length).fill(Infinity), start = this.near(x, y, (i) => !!this.open[i]);
    this.dist = dist;
    if (start < 0) return;
    dist[start] = 0;
    // Steps cost 1 or 1.41, so buckets of whole distance keep the flood close to sorted.
    const buckets: number[][] = [[start]];
    for (let b = 0; b < buckets.length; b++) for (let k = 0; k < (buckets[b]?.length ?? 0); k++) {
      const i = buckets[b]![k]!;
      if (Math.floor(dist[i]!) < b) continue;
      for (const [n, cost] of this.around(i)) { const d = dist[i]! + cost; if (d < dist[n]! - 1e-9) { dist[n] = d; (buckets[Math.floor(d)] ??= []).push(n); } }
    }
  }
  /** Direction to walk and distance left in pixels, or null when there is no way there. */
  from(x: number, y: number): { dx: number; dy: number; distance: number } | null {
    const { dist } = this;
    if (!dist) return null;
    // The very nearest cell can be a pocket with no way out, though the player beside it is free to go.
    let i = this.near(x, y, (n) => dist[n]! < Infinity);
    if (i < 0) return null;
    const direct = { dx: this.goal.x - x, dy: this.goal.y - y }, distance = Math.max(dist[i]! * this.cell, Math.hypot(direct.dx, direct.dy));
    for (let k = 0; k < LOOKAHEAD; k++) {
      let next = i;
      for (const [n] of this.around(i)) if (dist[n]! < dist[next]!) next = n;
      if (next === i) return { ...direct, distance };
      // Never aim through a wall: stop at the last cell in plain sight.
      if (k > 0 && !this.sees(x, y, this.centre(next))) break;
      i = next;
    }
    const p = this.centre(i);
    return { dx: p.x - x, dy: p.y - y, distance };
  }
}
