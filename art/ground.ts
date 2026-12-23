/** Paints the whole island in one pass and derives the collision grid and scenery from the same shapes. */
import { Canvas, hash, noise, rng } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';
import * as W from '../src/content/world.ts';

const { WORLD_W: WW, WORLD_H: WH, CELL } = W;
const CLIFF = 34;

function polyDist(x: number, y: number, pts: readonly W.Point[]): number {
  let best = 1e9;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!, dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}
const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }, pad = 0) =>
  Math.abs(x - r.x) <= r.w / 2 + pad && y >= r.y - pad && y <= r.y + r.h + pad;
const inBridge = (x: number, y: number, pad = 0) => Math.abs(x - W.BRIDGE.x) <= W.BRIDGE.w / 2 + pad && Math.abs(y - W.BRIDGE.y) <= W.BRIDGE.h / 2 + pad;

/** Positive inside the island; the unit is roughly pixels from shore. */
function landDepth(x: number, y: number): number {
  const nx = Math.abs(x - 640) / 590, ny = Math.abs(y - 470) / 425;
  const r = (nx ** 3.2 + ny ** 3.2) ** (1 / 3.2);
  return (1 - r) * 440 + (noise(x / 90, y / 90, 1) - 0.5) * 90 + (noise(x / 26, y / 26, 2) - 0.5) * 18;
}
function mountain(x: number, y: number): boolean {
  const m = W.MOUNTAIN;
  return ((x - m.x) / m.rx) ** 2 + ((y - m.y) / m.ry) ** 2 + (noise(x / 34, y / 34, 3) - 0.5) * 0.4 < 1;
}
const wobble = (x: number, y: number) => (noise(x / 9, y / 9, 6) - 0.5) * 6;
const pathDist = (x: number, y: number) => Math.min(...W.PATHS.map((p) => polyDist(x, y, p.points) - p.width));
const streamDist = (x: number, y: number) =>
  Math.min(polyDist(x, y, W.STREAM.points) - W.STREAM.width, (Math.hypot((x - W.POND.x) / W.POND.rx, (y - W.POND.y) / W.POND.ry) - 1) * W.POND.ry);
const plazaR = (x: number, y: number) => Math.hypot((x - W.PLAZA.x) / W.PLAZA.rx, (y - W.PLAZA.y) / W.PLAZA.ry);

const RAMPS: Record<W.BiomeId, Ramp> = { plaza: P.grass, meadow: P.grass, cipherwood: P.deepwood, silkmarsh: P.jade, relay: P.cool, amber: P.gold, crag: P.slate, shore: P.grass };

export interface World { ground: Canvas; foam: Canvas[]; solid: string[]; scenery: [string, number, number][]; blockers: [number, number, number, number][]; glints: [number, number][] }

export function paintWorld(): World {
  const g = new Canvas(WW, WH), land = new Float32Array(WW * WH), kind = new Uint8Array(WW * WH); // 0 water 1 land 2 cliff 3 deck
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const i = y * WW + x, depth = landDepth(x, y); land[i] = depth;
    if (depth <= 0) {
      const d = -depth + (noise(x / 20, y / 12, 11) - 0.5) * 14;
      g.px(x, y, d < 14 ? P.water[3] : d < 46 ? P.water[2] : P.water[1]);
      if (depth > -9 && depth <= 0) { kind[i] = 0; }
      continue;
    }
    kind[i] = 1;
    // Rock: plateau top, then the cliff face below its rim
    if (mountain(x, y)) {
      kind[i] = 2;
      const n = noise(x / 22, y / 16, 13), rim = !mountain(x, y + 3) || !mountain(x + 3, y) || !mountain(x - 3, y);
      g.px(x, y, rim ? P.slate[4] : n > 0.66 ? P.slate[3] : n > 0.4 ? P.slate[2] : noise(x / 7, y / 7, 14) > 0.7 ? P.slate[1] : P.slate[2]); continue;
    }
    let face = -1; for (let k = 1; k <= CLIFF; k++) if (mountain(x, y - k)) { face = k; break; }
    if (face > 0) {
      kind[i] = 2; const st = noise(x / 6, y / 26, 15) + (hash(Math.floor(x / 9), Math.floor((y + x * 0.2) / 11), 3) - 0.5) * 0.3;
      g.px(x, y, face > CLIFF - 3 ? P.night[2] : face < 4 ? P.slate[3] : st > 0.6 ? P.slate[2] : st > 0.35 ? P.slate[1] : P.slate[0]); continue;
    }
    const sd = streamDist(x, y) + wobble(x, y) * 0.5;
    if (sd < 0) { kind[i] = 0; g.px(x, y, sd > -3 ? P.water[3] : noise(x / 12, y / 5, 16) > 0.6 ? P.water[3] : P.water[2]); continue; }

    const biome = W.biomeAt(x + (noise(x / 40, y / 40, 21) - 0.5) * 110, y + (noise(x / 40, y / 40, 22) - 0.5) * 110);
    const r = RAMPS[biome], w = wobble(x, y);
    // Paving
    const pr = plazaR(x, y);
    if (pr < 1) {
      const a = Math.atan2((y - W.PLAZA.y) * 1.7, x - W.PLAZA.x), ring = Math.floor(pr * 9), seg = ((a + Math.PI) * (3 + ring * 1.6)) + ring * 0.5;
      const joint = pr * 9 - ring < 0.1 || seg % 1 < 0.09, h = hash(ring, Math.floor(seg), 5);
      let c: string = joint ? P.sand[1] : ring === 7 ? P.crystal[h > 0.5 ? 2 : 1] : ring === 4 ? P.path[1] : h > 0.66 ? P.sand[4] : h > 0.3 ? P.sand[3] : P.sand[2];
      if (pr > 0.975) c = P.stone[1]; g.px(x, y, c); continue;
    }
    const pd = pathDist(x, y) + w * 0.7;
    const shore = depth + w; const beach = (biome === 'shore' ? 44 : 17);
    if (shore < beach && biome !== 'crag') {
      const n = noise(x / 14, y / 7, 31); g.px(x, y, shore < 5 ? P.sand[1] : shore > beach - 2 ? P.sand[1] : n > 0.66 ? P.sand[4] : n < 0.24 ? P.sand[2] : P.sand[3]);
      if (pd > 0) { if (hash(x, y, 33) > 0.995) g.px(x, y, P.sand[0]); continue; }
    }
    if (pd < 0) {
      const n = noise(x / 8, y / 5, 41), pr2 = biome === 'crag' ? P.stone : biome === 'relay' ? P.sand : P.path;
      g.px(x, y, pd > -1.6 ? pr2[1] : pd > -3.2 ? pr2[2] : n > 0.72 ? pr2[4] : n < 0.22 ? pr2[2] : pr2[3]);
      if (hash(x >> 1, y >> 1, 42) > 0.985) g.px(x, y, pr2[1]); continue;
    }
    // Turf in soft, stepped patches
    const n = noise(x / 34, y / 26, 51) * 0.65 + noise(x / 11, y / 8, 52) * 0.35;
    const d = ((x + y) & 1) * 0.02; let v = n + d > 0.62 ? 3 : n + d > 0.36 ? 2 : 1; if (biome === 'crag') v = Math.max(0, v - 0);
    if (sd < 4) v = 1; if (pd < 2.2) v = 1; if (shore < beach + 2.5) v = 1;
    g.px(x, y, r[v as 0]);
    // Blade marks
    const t = hash(Math.floor(x / 5), Math.floor(y / 5), 61); if (t > 0.86 && v === 2) { const lx = x % 5, ly = y % 5; if ((lx === 1 && ly > 0 && ly < 3) || (lx === 3 && ly > 0 && ly < 3) || (lx === 2 && ly === 3)) g.px(x, y, r[t > 0.93 ? 1 : 3]); }
  }
  // Wet sand and drop shadow line under the shore edge
  for (let y = 1; y < WH; y++) for (let x = 0; x < WW; x++) { const i = y * WW + x; if (!kind[i] && kind[i - WW] && land[i]! > -8) for (let k = 0; k < 3; k++) g.px(x, y + k, land[i]! > 0 ? P.green[1] : P.sand[0], 170 - k * 40); }

  // Bridge and dock
  const deck = (x0: number, y0: number, w: number, h: number) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x0 + x, Y = y0 + y, m = y % 6; g.px(X, Y, m === 5 ? P.wood[1] : m === 0 ? P.wood[4] : hash(Math.floor(y / 6), Math.floor(x / 11), 4) > 0.7 ? P.wood[2] : P.wood[3]); if (Y < WH) kind[Y * WW + X] = 3; }
    for (const x of [x0 - 2, x0 + w]) { for (let y = 0; y < h; y++) { g.px(x, y0 + y, P.wood[2]); g.px(x + 1, y0 + y, P.wood[1]); } for (let y = 0; y < h; y += 12) { g.rect(x - 1, y0 + y - 5, 4, 8, INK); g.rect(x, y0 + y - 4, 2, 6, P.wood[4]); } }
    g.rect(x0 - 2, y0 + h, w + 4, 4, P.wood[0]);
  };
  deck(W.BRIDGE.x - W.BRIDGE.w / 2, W.BRIDGE.y - W.BRIDGE.h / 2, W.BRIDGE.w, W.BRIDGE.h);
  deck(W.DOCK.x - W.DOCK.w / 2, W.DOCK.y, W.DOCK.w, W.DOCK.h);
  // Mine rails beside the vault
  for (let x = 532; x < 584; x++) { if (x % 6 < 3) g.rect(x, 232, 1, 9, P.wood[1]); g.px(x, 234, P.stone[4]); g.px(x, 239, P.stone[3]); }

  // Foam frames
  const foam = [0, 1, 2].map((f) => {
    const c = new Canvas(WW, WH);
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      if (kind[y * WW + x] !== 0) continue; const d = -land[y * WW + x]!; if (d < 0) continue;
      const e = d + (noise(x / 13, y / 13, 71) - 0.5) * 5, a = 3 + f * 1.5, b = 11 + f * 2;
      if (e > a - 1.6 && e < a) c.px(x, y, P.white, 230); else if (e > b && e < b + 1.2 && noise(x / 9, y / 9, 72) > 0.42) c.px(x, y, P.water[4], 190);
    }
    return c;
  });

  // Collision grid: a cell is solid when most of it cannot be stood on
  const solid: string[] = [];
  for (let cy = 0; cy < WH / CELL; cy++) { let row = ''; for (let cx = 0; cx < WW / CELL; cx++) { let bad = 0; for (let j = 1; j < CELL; j += 2) for (let i = 1; i < CELL; i += 2) { const k = kind[(cy * CELL + j) * WW + cx * CELL + i]!; if (k === 0 || k === 2) bad++; } row += bad >= 6 ? '#' : '.'; } solid.push(row); }

  // Scenery
  const rand = rng(2026), scenery: World['scenery'] = [], blockers: World['blockers'] = [], placed: [number, number, number][] = [];
  const TREES: Record<W.BiomeId, string[]> = { plaza: ['tree-meadow-0'], meadow: ['tree-meadow-0', 'tree-meadow-1'], cipherwood: ['tree-cipher-0', 'tree-cipher-0', 'tree-cipher-1'], silkmarsh: ['tree-silk-0', 'tree-silk-1'], relay: ['tree-relay-0'], amber: ['tree-amber-0', 'tree-amber-1', 'tree-amber-2'], crag: [], shore: ['tree-meadow-0'] };
  const SMALL: Record<W.BiomeId, string[]> = {
    plaza: ['flower-red', 'flower-amber', 'tuft-green', 'bush-green'], meadow: ['flower-red', 'flower-pink', 'flower-amber', 'tuft-green', 'tuft-green', 'bush-berry'], cipherwood: ['flower-purple', 'flower-blue', 'tuft-teal', 'tuft-teal', 'bush-teal', 'rock-1'],
    silkmarsh: ['flower-pink', 'tuft-jade', 'tuft-jade', 'bush-jade'], relay: ['flower-blue', 'tuft-cool', 'tuft-cool', 'rock-0'], amber: ['flower-red', 'tuft-gold', 'tuft-gold', 'bush-gold'], crag: ['rock-1', 'rock-1'], shore: ['tuft-green', 'flower-amber', 'rock-0'] };
  const actors = [...W.NPCS.map((n) => [n.x, n.y, 22 + (n.wander ?? 0)]), ...W.OBJECTS.map((o) => [o.x, o.y, 26]), ...W.DECOR.map((o) => [o.x, o.y, 22])] as [number, number, number][];
  const clear = (x: number, y: number, r: number, tall: boolean): boolean => {
    for (const [dx, dy] of [[0, 0], [-r, 0], [r, 0], [0, -r * 0.6], [0, r * 0.5]] as const) { const X = Math.round(x + dx), Y = Math.round(y + dy); if (X < 0 || Y < 0 || X >= WW || Y >= WH || kind[Y * WW + X] !== 1) return false; if (pathDist(X, Y) < 5 || plazaR(X, Y) < 1.08) return false; }
    if (inRect(x, y, W.DOCK, 30) || inBridge(x, y, 18)) return false;
    // Keep facades visible: nothing tall in front of a building
    for (const b of W.BUILDINGS) if (Math.abs(x - b.x) < b.solidW / 2 + 20 && y > b.y - b.solidH - 14 && y < b.y + (tall ? 66 : 14)) return false;
    return actors.every(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) > ar + (tall && y > ay ? 18 : 0));
  };
  for (let i = 0; i < 9000; i++) {
    const x = Math.round(rand() * WW), y = Math.round(rand() * WH), b = W.biomeAt(x, y), list = TREES[b]; if (!list.length || land[y * WW + x]! < 26) continue;
    const dens = noise(x / 80, y / 80, 81) + (land[y * WW + x]! < 90 ? 0.22 : 0); if (dens < 0.5) continue;
    if (!clear(x, y, 14, true) || placed.some((p) => Math.hypot((p[0] - x), (p[1] - y) * 1.3) < 27)) continue;
    placed.push([x, y, 1]); scenery.push([list[Math.floor(rand() * list.length)]!, x, y]); blockers.push([x - 6, y - 7, 12, 7]);
  }
  for (let i = 0; i < 5200; i++) {
    const x = Math.round(rand() * WW), y = Math.round(rand() * WH), b = W.biomeAt(x, y); if (land[y * WW + x]! < (b === 'shore' ? 50 : 24)) continue;
    if (noise(x / 50, y / 50, 91) < 0.45 || !clear(x, y, 6, false) || placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < (p[2] ? 17 : 11))) continue;
    if (b === 'crag' && rand() < 0.7) continue;
    const s = SMALL[b][Math.floor(rand() * SMALL[b].length)]!; placed.push([x, y, 0]); scenery.push([s, x, y]);
    if (s.startsWith('bush') || s.startsWith('rock')) blockers.push([x - 9, y - 7, 18, 7]);
  }
  for (let i = 0; i < 1500 && scenery.length < 1400; i++) { const x = Math.round(rand() * WW), y = Math.round(rand() * WH); if (kind[y * WW + x] !== 1) continue; const s = streamDist(x, y); if (s > 3 && s < 9 && !inBridge(x, y, 14) && placed.every((p) => Math.hypot(p[0] - x, p[1] - y) > 13)) { placed.push([x, y, 0]); scenery.push(['reed', x, y]); } }
  const glints: World['glints'] = []; while (glints.length < 130) { const x = Math.round(rand() * WW), y = Math.round(rand() * WH); if (kind[y * WW + x] === 0 && (land[y * WW + x]! < -18 || (land[y * WW + x]! > 0 && rand() < 0.4))) glints.push([x, y]); }
  // Soft contact shadows baked under fixed objects
  const shade = (x: number, y: number, rx: number, ry: number) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) g.px(x + i, y + j, P.night[0], 62); };
  for (const b of W.BUILDINGS) for (let j = -8; j < 6; j++) g.rect(b.x - b.solidW / 2 - 2, b.y + j, b.solidW + 10 - Math.max(0, j) * 2, 1, P.night[0], 70);
  for (const [s, x, y] of scenery) if (s.startsWith('tree')) shade(x + 2, y - 1, 15, 6); else if (/bush|rock/.test(s)) shade(x + 1, y - 1, 11, 4);
  for (const o of [...W.OBJECTS, ...W.DECOR]) if (o.solidW) shade(o.x + 2, o.y - 1, Math.round(o.solidW / 2 + 4), 5);
  return { ground: g, foam, solid, scenery, blockers, glints };
}
