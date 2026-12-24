/** Interiors: painted room shells and the furniture that stands in them. */
import { Canvas, hash } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';
import { crystalShape, envelope } from './buildings.ts';
import type { RoomLayout } from '../src/challenges/types.ts';

function shell(l: RoomLayout, wallH: number, trim: Ramp): Canvas {
  const c = new Canvas(l.w, l.h), f = l.floor;
  c.rect(f.x - 8, f.y - wallH - 8, f.w + 16, f.h + wallH + 16, INK);
  c.rect(f.x - 7, f.y - wallH - 7, f.w + 14, f.h + wallH + 14, trim[1]); c.rect(f.x - 7, f.y - wallH - 7, f.w + 14, 2, trim[3]);
  c.rect(f.x - 1, f.y - wallH - 1, f.w + 2, f.h + wallH + 2, INK);
  return c;
}
/** The way out: a gap in the front wall with daylight and a mat. */
function exit(c: Canvas, l: RoomLayout, r: Ramp): void {
  const { x } = l.door, y = l.floor.y + l.floor.h;
  c.rect(x - 16, y - 2, 32, 11, INK); c.rect(x - 14, y - 2, 28, 10, P.sand[4]); c.rect(x - 14, y + 4, 28, 4, P.white);
  c.rect(x - 15, y - 13, 30, 11, r[1]); c.rect(x - 14, y - 12, 28, 9, r[2]); for (let i = 0; i < 28; i += 4) c.rect(x - 14 + i, y - 12, 1, 9, r[3]);
}
function shadowUnder(c: Canvas, l: RoomLayout): void {
  for (const o of l.objects) if (o.solidW) for (let y = -4; y <= 3; y++) for (let x = -o.solidW / 2 - 3; x <= o.solidW / 2 + 4; x++) if ((x / (o.solidW / 2 + 4)) ** 2 + (y / 5) ** 2 <= 1) c.px(o.x + x, o.y + y, P.night[0], 70);
}

export function inboxRoom(l: RoomLayout): Canvas {
  const H = 58, c = shell(l, H, P.wood), f = l.floor, top = f.y - H;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const row = Math.floor(y / 9), o = (x + row * 23) % 52, h = hash(Math.floor((x + row * 23) / 52), row, 3);
    c.px(f.x + x, f.y + y, y % 9 === 8 || o === 0 ? P.wood[2] : y % 9 === 0 ? P.wood[4] : h > 0.72 ? P.cream[1] : h > 0.36 ? P.wood[4] : P.sand[1]);
  }
  // A long blue rug from the door to the terminal
  c.rect(144, f.y + 34, 48, 90, INK, 90); c.rect(145, f.y + 34, 46, 89, P.blue[1]); c.rect(148, f.y + 37, 40, 83, P.blue[2]); c.rect(151, f.y + 40, 34, 77, P.blue[1]); c.rect(153, f.y + 42, 30, 73, P.blue[2]);
  for (let i = 0; i < 4; i++) envelope(c, 161, f.y + 48 + i * 17, 14, 9);
  // Wall: cream boards under a red picture rail
  for (let y = 0; y < H; y++) for (let x = 0; x < f.w; x++) c.px(f.x + x, top + y, x % 12 === 0 ? P.cream[0] : x % 12 === 1 ? P.cream[4] : P.cream[2]);
  c.rect(f.x, top, f.w, 5, P.red[1]); c.rect(f.x, top + 5, f.w, 1, P.red[3]); c.rect(f.x, top + H - 7, f.w, 7, P.wood[1]); c.rect(f.x, top + H - 7, f.w, 1, P.wood[3]); c.rect(f.x, f.y, f.w, 4, INK, 60);
  // Pigeonholes, badly overfilled
  for (const [px, cols] of [[62, 7], [204, 3]] as const) {
    c.rect(px - 2, top + 9, cols * 12 + 3, 40, INK); c.rect(px - 1, top + 10, cols * 12 + 1, 38, P.wood[2]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < cols; i++) {
      const X = px + i * 12, Y = top + 12 + j * 12, h = hash(i + px, j, 5); c.rect(X, Y, 10, 10, P.night[1]);
      for (let k = 0; k < 2 + h * 4; k++) c.rect(X + 1 + (k % 2), Y + 8 - k * 2, 8, 1, k % 2 ? P.cream[2] : P.white);
      if (h > 0.6) { c.rect(X + 2, Y + 2, 7, 5, P.white); c.px(X + 5, Y + 4, h > 0.8 ? P.breach[2] : P.red[2]); }
    }
  }
  // Pneumatic tubes and the wall clock, stopped at 02:47
  for (const y of [top + 11, top + 17]) { c.rect(148, y, 54, 5, INK); c.rect(148, y + 1, 54, 3, P.blue[3]); c.rect(148, y + 1, 54, 1, P.blue[4]); for (let x = 156; x < 202; x += 15) c.rect(x, y, 4, 5, P.amber[2]); }
  for (const x of [148, 156]) { c.rect(x, top + 11, 6, 40, INK); c.rect(x + 1, top + 11, 4, 40, P.blue[3]); c.rect(x + 1, top + 11, 1, 40, P.blue[4]); }
  c.ellipse(302, top + 22, 9, 9, INK); c.ellipse(302, top + 22, 8, 8, P.wood[3]); c.ellipse(302, top + 22, 6, 6, P.white); c.line(302, top + 22, 305, top + 20, INK); c.line(302, top + 22, 298, top + 25, P.breach[2]);
  // Loose letters on the floor
  for (let i = 0; i < 26; i++) { const x = 24 + hash(i, 1) * 286, y = f.y + 14 + hash(i, 2) * 108; if (Math.abs(x - 168) < 30) continue; c.rect(x + 1, y + 1, 9, 6, P.night[0], 70); c.rect(x, y, 9, 6, P.white); c.rect(x, y + 5, 9, 1, P.cream[1]); c.line(x, y, x + 4, y + 3, P.cream[0]); c.line(x + 8, y, x + 4, y + 3, P.cream[0]); c.px(x + 4, y + 3, i % 4 ? P.red[2] : P.breach[2]); }
  exit(c, l, P.red); shadowUnder(c, l); return c;
}

export function cipherRoom(l: RoomLayout): Canvas {
  const H = 66, c = shell(l, H, P.slate), f = l.floor, top = f.y - H, cx = 160, cy = f.y + 66;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const X = f.x + x, Y = f.y + y, r = Math.hypot((X - cx) / 1.35, Y - cy), a = Math.atan2(Y - cy, (X - cx) / 1.35), ring = Math.floor(r / 13), n = 6 + ring * 5, u = ((a + Math.PI) / (Math.PI * 2)) * n + ring * 0.5;
    const joint = r % 13 < 1 || (u % 1) * ((Math.PI * 2 * r) / n) < 1, h = hash(ring, Math.floor(u) % n, 6);
    c.px(X, Y, joint ? P.night[2] : ring === 4 ? P.purple[h > 0.5 ? 2 : 1] : h > 0.66 ? P.slate[3] : h > 0.3 ? P.slate[2] : P.night[4]);
  }
  // Inlaid alphabet ring
  for (let i = 0; i < 26; i++) { const a = (i * Math.PI * 2) / 26; c.rect(cx + Math.cos(a) * 77 - 1, cy + Math.sin(a) * 57 - 1, 3, 3, i % 3 ? P.amber[2] : P.crystal[3]); }
  // Curved stone wall
  for (let y = 0; y < H; y++) for (let x = 0; x < f.w; x++) {
    const row = Math.floor(y / 9), o = (x + (row % 2) * 10) % 20, h = hash(Math.floor((x + (row % 2) * 10) / 20), row, 8), e = Math.abs(x - f.w / 2) / (f.w / 2);
    let v = y % 9 === 8 || o === 19 ? 1 : h > 0.7 ? 3 : 2; if (e > 0.82) v--; c.px(f.x + x, top + y, P.slate[Math.max(0, v) as 0]);
  }
  c.rect(f.x, top, f.w, 5, P.purple[1]); c.rect(f.x, top + 5, f.w, 1, P.purple[3]); c.rect(f.x, top + H - 6, f.w, 6, P.night[2]); c.rect(f.x, top + H - 6, f.w, 1, P.night[4]); c.rect(f.x, f.y, f.w, 4, INK, 80);
  // Night windows
  for (const x of [128, 184]) { c.ellipse(x, top + 28, 9, 13, INK); c.ellipse(x, top + 28, 8, 12, P.slate[4]); c.ellipse(x, top + 28, 6, 10, P.blue[0]); for (let i = 0; i < 5; i++) c.px(x - 4 + hash(i, x) * 8, top + 21 + hash(i, x, 2) * 13, P.amber[4]); c.rect(x, top + 19, 1, 19, P.slate[4]); }
  // Fallen tape from the wheel
  for (let i = 0; i < 70; i++) { const x = 120 - i * 0.6 + Math.sin(i / 5) * 7, y = f.y + 26 + i * 0.7; c.rect(x, y, 5, 3, i % 5 ? P.white : P.cream[1]); if (i % 3 === 0) c.px(x + 2, y + 1, INK); }
  exit(c, l, P.purple); shadowUnder(c, l); return c;
}

/** Spokes and rings of silver thread. `cut` lists the spokes that hang loose. */
function silk(c: Canvas, cx: number, cy: number, ends: [number, number][], rings: number[], cut: number[], k: string): void {
  const n = ends.length, sag = (i: number, r: number): [[number, number], [number, number], [number, number]] => { const [ax, ay] = ends[i]!, [bx, by] = ends[(i + 1) % n]!; return [[cx + ax * r, cy + ay * r], [cx + ((ax + bx) / 2) * r * 0.86, cy + ((ay + by) / 2) * r * 0.86], [cx + bx * r, cy + by * r]]; };
  ends.forEach(([x, y], i) => {
    if (!cut.includes(i)) c.line(cx, cy, cx + x, cy + y, k);
    for (const r of rings) { if (cut.includes(i) || cut.includes((i + 1) % n)) continue; const [a, m, b] = sag(i, r); c.line(...a, ...m, k); c.line(...m, ...b, k); }
  });
}
export function webRoom(l: RoomLayout): Canvas {
  const H = 70, c = shell(l, H, P.jade), f = l.floor, top = f.y - H, cx = l.door.x, cy = f.y + 66;
  // Woven rugs over warm boards
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const X = f.x + x, Y = f.y + y, r = Math.hypot((X - cx) / 1.75, Y - cy), a = Math.atan2(Y - cy, (X - cx) / 1.75), row = Math.floor(y / 8), h = hash(Math.floor((x + row * 31) / 46), row, 9);
    let k: string = y % 8 === 7 || (x + row * 31) % 46 === 0 ? P.brick[1] : h > 0.6 ? P.brick[4] : h > 0.3 ? P.brick[3] : P.wood[3];
    if (r < 60) { const petal = Math.abs(Math.sin(a * 6)) * 6; k = r > 58 ? P.jade[0] : r > 54 ? P.amber[3] : r > 50 ? P.jade[1] : r > 38 + petal ? P.jade[2] : r > 35 + petal ? P.cream[3] : r > 20 ? P.pink[(X + Y) % 6 === 0 ? 1 : 2] : r > 18 ? P.amber[3] : P.pink[1]; if ((X * 3 + Y) % 7 === 0 && r < 58) k = r > 38 + petal ? P.jade[1] : k; }
    c.px(X, Y, k);
  }
  // Striped canvas walls, folding as they turn away
  for (let x = 0; x < f.w; x++) {
    const a = Math.asin((x - f.w / 2) / (f.w / 2 + 2)) * 9 + 20, fold = a % 1, s = Math.floor(a) % 2 ? P.pink : P.cream, e = Math.abs(x - f.w / 2) / (f.w / 2);
    for (let y = 0; y < H; y++) { let v = fold > 0.86 ? 1 : fold > 0.66 ? 2 : 3; if (e > 0.8) v--; if (y < 14) v--; c.px(f.x + x, top + y, s[Math.max(0, v) as 0]); }
  }
  // Scalloped valance, skirting and rope
  for (let x = 0; x < f.w; x++) { const d = Math.abs(x % 16 - 7.5); c.rect(f.x + x, top, 1, 11 - d * 0.8, P.jade[d > 6 ? 0 : x % 32 < 16 ? 2 : 1]); c.px(f.x + x, top + 11 - Math.floor(d * 0.8), P.amber[3]); }
  c.rect(f.x, top, f.w, 2, P.jade[3]); c.rect(f.x, f.y - 6, f.w, 6, P.wood[1]); c.rect(f.x, f.y - 6, f.w, 1, P.amber[2]); c.rect(f.x, f.y, f.w, 4, INK, 70);
  // Dark drape behind the web, tied back with gold
  c.rect(114, top + 9, 108, H - 15, INK); c.rect(115, top + 9, 106, H - 16, P.purple[0]);
  for (let x = 0; x < 106; x += 7) c.rect(115 + x, top + 9, 2, H - 16, P.night[1]);
  for (const s of [-1, 1]) for (let y = 0; y < H - 16; y++) { const w = Math.round(15 - Math.sin((y / (H - 16)) * Math.PI) * 8); for (let i = 0; i < w; i++) c.px(168 + s * (53 - i), top + 9 + y, P.purple[i % 4 === 3 ? 1 : i % 4 === 0 ? 3 : 2]); }
  for (const x of [115, 213]) c.rect(x, top + 34, 8, 3, P.amber[3]);
  // Strings of paper lanterns
  for (const [x0, x1] of [[18, 112], [224, 318]] as const) for (let i = 0; i <= 47; i++) { const x = x0 + ((x1 - x0) * i) / 47, y = top + 14 + Math.sin((i / 47) * Math.PI) * 8; c.rect(x, y, 2, 1, INK); if (i % 12 === 6) { const r = [P.amber, P.breach, P.crystal, P.amber][Math.floor(i / 12)]!; c.ellipse(x, y + 5, 3, 4, INK); c.ellipse(x, y + 5, 2, 3, r === P.breach ? P.pink[2] : r[3]); c.px(x - 1, y + 4, P.white); } }
  // Playbills
  for (const [x, r] of [[66, P.blue], [280, P.red]] as const) { c.rect(x, top + 32, 18, 24, INK); c.rect(x + 1, top + 33, 16, 22, P.white); c.rect(x + 3, top + 35, 12, 9, r[2]); c.ellipse(x + 8.5, top + 40, 3, 3, r[4]); for (let i = 0; i < 3; i++) c.rect(x + 3, top + 47 + i * 2, 12 - i * 3, 1, P.stone[1]); }
  // Snapped thread ends across the floor, still glowing
  for (const [x, y, n] of [[136, f.y + 12, 22], [196, f.y + 16, 18], [214, f.y + 8, 14]] as const) for (let i = 0; i < n; i++) c.px(x + i, y + Math.sin(i / 3) * 2, i > n - 4 ? P.breach[3] : P.white);
  exit(c, l, P.jade); shadowUnder(c, l); return c;
}

/** The site itself, as a web: one bright, loose gap for every page still cut. */
function greatweb(mended: number): Canvas {
  const c = new Canvas(104, 66), cx = 52, cy = 32, ends: [number, number][] = [[-46, -8], [-34, -28], [-12, -30], [12, -30], [34, -28], [46, -8], [40, 18], [15, 31], [-15, 31], [-40, 18]], cut = [1, 5, 8].slice(mended);
  silk(c, cx, cy, ends, [0.28, 0.5, 0.72, 0.94], cut, P.stone[4]);
  for (const i of [1, 5, 8]) {
    const [x, y] = ends[i]!, a = Math.atan2(y, x);
    if (!cut.includes(i)) { for (const r of [0.28, 0.5, 0.72, 0.94]) c.rect(cx + x * r - 1, cy + y * r - 1, 2, 2, P.crystal[3]); continue; }
    for (let k = 0; k < 14; k++) { c.px(cx + Math.cos(a) * (8 + k * 0.7) + Math.sin(k) * 1.2, cy + Math.sin(a) * (8 + k * 0.4) + k * 0.7, P.stone[4]); c.px(cx + x * (1 - k * 0.02) + Math.sin(k), cy + y + k * 0.8, P.stone[4]); }
    for (const [ex, ey] of [[cx + Math.cos(a) * 18, cy + Math.sin(a) * 13 + 10], [cx + x * 0.74, cy + y + 11]] as const) { c.rect(ex - 1, ey - 1, 3, 3, P.breach[2]); c.px(ex, ey, P.breach[4]); }
  }
  // The brass spider
  const eye = mended === 3 ? P.crystal[3] : P.breach[3];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const kx = cx + s * (9 + i), ky = cy - 9 + i * 5; c.line(cx + s * 4, cy - 1 + i, kx, ky, P.amber[1]); c.line(kx, ky, kx + s * 4, ky + 5, P.amber[1]); }
  c.ellipse(cx, cy + 5, 6, 6, INK); c.ellipse(cx, cy + 5, 5, 5, P.amber[2]); c.ellipse(cx - 1, cy + 4, 3, 3, P.amber[3]); c.rect(cx - 3, cy + 7, 7, 1, P.amber[1]);
  c.ellipse(cx, cy - 2, 5, 4, INK); c.ellipse(cx, cy - 2, 4, 3, P.amber[3]); c.rect(cx - 3, cy - 3, 2, 2, eye); c.rect(cx + 2, cy - 3, 2, 2, eye); return c;
}
function bookdesk(f: number): Canvas {
  const c = new Canvas(74, 56);
  c.rect(4, 28, 66, 6, P.wood[4]); c.rect(4, 28, 66, 1, P.cream[3]); c.rect(6, 34, 62, 20, P.jade[1]); for (let i = 0; i < 6; i++) c.poly([[6 + i * 10.4, 34], [16 + i * 10.4, 34], [11 + i * 10.4, 43]], i % 2 ? P.cream[2] : P.pink[2]); c.rect(6, 51, 62, 3, P.jade[0]);
  c.rect(18, 3, 38, 24, P.pink[1]); c.rect(18, 3, 38, 2, P.pink[3]); c.rect(21, 7, 32, 17, P.night[0]); c.rect(22, 8, 30, 3, P.pink[2]);
  c.rect(24, 13, 14, 1, P.crystal[3]); c.rect(24, 16, 22, 3, P.white); c.rect(25, 17, f ? 10 : 7, 1, P.breach[1]); c.rect(24, 21, 9, 2, P.jade[3]); if (f) c.rect(48, 16, 1, 3, P.crystal[3]);
  c.rect(24, 27, 26, 3, P.stone[3]); c.rect(25, 28, 24, 1, P.stone[1]);
  c.ellipse(63, 25, 4, 3, P.amber[2]); c.rect(62, 20, 2, 2, P.amber[4]); c.rect(59, 27, 9, 1, P.wood[1]); c.rect(7, 24, 9, 4, P.white); c.rect(8, 25, 7, 1, P.stone[1]); return c.outline();
}
function mendloom(f: number): Canvas {
  const c = new Canvas(68, 66);
  c.rect(5, 5, 5, 58, P.wood[2]); c.rect(58, 5, 5, 58, P.wood[2]); c.rect(5, 5, 1, 58, P.wood[4]); c.rect(58, 5, 1, 58, P.wood[4]); c.rect(3, 3, 62, 5, P.wood[3]); c.rect(3, 3, 62, 1, P.wood[4]);
  for (let x = 12; x < 57; x += 2) c.rect(x, 8, 1, 42, x % 4 ? P.cream[3] : P.stone[4]);
  for (let y = 0; y < 18; y++) for (let x = 11; x < 57; x++) c.px(x, 32 + y, y % 6 === 0 ? P.amber[3] : (Math.abs(x - 34) + y) % 12 < 6 ? P.pink[2] : P.jade[2]);
  c.rect(10, 26 + f, 48, 3, P.wood[4]); c.rect(f ? 40 : 18, 29, 9, 3, P.amber[2]); c.rect(8, 50, 52, 5, P.wood[3]); c.rect(8, 50, 52, 1, P.wood[4]); c.rect(14, 57, 40, 3, P.wood[1]); return c.outline();
}
function threadreel(): Canvas {
  const c = new Canvas(48, 58); c.rect(5, 4, 4, 50, P.wood[2]); c.rect(39, 4, 4, 50, P.wood[2]); c.rect(3, 50, 42, 5, P.wood[1]); c.rect(3, 50, 42, 1, P.wood[3]);
  ([P.pink, P.crystal, P.amber] as const).forEach((r, i) => { const y = 7 + i * 14; c.rect(7, y + 4, 34, 2, P.wood[4]); c.rect(12, y, 3, 11, P.wood[3]); c.rect(33, y, 3, 11, P.wood[3]); for (let x = 15; x < 33; x++) c.rect(x, y + 1, 1, 9, r[x % 3 ? 2 : 1]); c.rect(15, y + 2, 18, 1, r[3]); });
  c.line(33, 44, 41, 53, P.breach[2]); c.line(33, 45, 40, 54, P.breach[2]); return c.outline();
}
function patternbook(): Canvas { const c = new Canvas(34, 42); c.rect(14, 20, 6, 17, P.wood[2]); c.rect(9, 36, 16, 3, P.wood[1]); c.poly([[3, 15], [30, 15], [27, 22], [6, 22]], P.jade[1]); c.rect(4, 6, 13, 13, P.white); c.rect(17, 6, 13, 13, P.cream[3]); c.rect(16, 6, 1, 13, P.stone[2]); for (let i = 0; i < 4; i++) { c.line(6, 8 + i * 3, 14, 8 + ((i + 1) % 4) * 3, P.pink[1]); c.rect(19, 8 + i * 3, 9 - (i % 2) * 3, 1, P.stone[1]); } c.rect(26, 4, 2, 9, P.breach[2]); return c.outline(); }
function passrack(): Canvas { const c = new Canvas(56, 38); c.rect(2, 2, 52, 34, P.wood[2]); c.rect(2, 2, 52, 2, P.wood[4]); c.rect(4, 5, 48, 29, P.jade[0]); [P.pink, P.grass, P.jade, P.jade, P.water].forEach((r, i) => { const x = 7 + (i % 3) * 15, y = 7 + Math.floor(i / 3) * 14; c.rect(x + 4, y - 1, 3, 2, P.amber[3]); c.rect(x, y, 12, 11, P.white); c.rect(x + 1, y + 1, 5, 6, r[2]); c.rect(x + 7, y + 2, 4, 1, P.stone[1]); c.rect(x + 7, y + 4, 3, 1, P.stone[1]); c.rect(x + 1, y + 8, 10, 2, i === 1 || i === 3 ? P.breach[2] : P.crystal[2]); }); return c.outline(); }
function costumes(): Canvas {
  const c = new Canvas(46, 60); c.rect(4, 5, 2, 50, P.wood[2]); c.rect(40, 5, 2, 50, P.wood[2]); c.rect(3, 6, 40, 2, P.amber[2]); c.rect(2, 53, 6, 3, P.wood[1]); c.rect(38, 53, 6, 3, P.wood[1]);
  ([[7, P.purple, 34], [15, P.red, 28], [23, P.blue, 36], [31, P.amber, 26]] as const).forEach(([x, r, h]) => { c.poly([[x + 1, 10], [x + 7, 10], [x + 9, 10 + h], [x - 1, 10 + h]], r[2]); c.line(x + 1, 12, x, 9 + h, r[3]); c.line(x + 6, 12, x + 8, 9 + h, r[1]); for (let i = 0; i < 5; i++) c.px(x + 2 + (i * 3) % 6, 15 + i * 5, r[4]); });
  c.rect(13, 1, 12, 2, P.night[1]); c.rect(15, 0, 8, 2, P.night[1]); c.rect(9, 49, 28, 6, P.wood[2]); c.rect(9, 49, 28, 1, P.wood[4]); return c.outline();
}
function cushions(s: number): Canvas { const c = new Canvas(40, 30), a = s ? P.jade : P.purple, b = s ? P.amber : P.pink; for (const [x, y, r] of [[13, 20, a], [27, 21, b], [20, 11, s ? P.pink : P.crystal]] as const) { c.ellipse(x, y, 10, 6, r[1]); c.ellipse(x - 1, y - 1, 9, 5, r[2]); c.ellipse(x - 3, y - 3, 4, 1, r[4]); c.px(x, y, P.amber[3]); } return c.outline(); }
function silklamp(): Canvas { const c = new Canvas(22, 46); c.rect(10, 20, 2, 22, P.wood[1]); c.rect(6, 41, 10, 3, P.wood[1]); c.ellipse(11, 12, 8, 9, P.amber[2]); c.ellipse(10, 11, 6, 8, P.amber[3]); c.ellipse(9, 10, 2, 5, P.amber[4]); for (const y of [7, 12, 17]) c.rect(4, y, 15, 1, P.amber[1]); c.rect(8, 1, 6, 3, P.breach[1]); c.rect(8, 20, 6, 2, P.breach[1]); return c.outline(); }
function petal(): Canvas { const c = new Canvas(6, 5); c.ellipse(2.5, 2, 2, 1, P.pink[2]); c.px(1, 1, P.pink[4]); return c; }

export function networkRoom(l: RoomLayout): Canvas {
  const H = 70, c = shell(l, H, P.blue), f = l.floor, top = f.y - H;
  // Rubber floor tiles with a worn track from the door to the scope
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const i = Math.floor(x / 16), j = Math.floor(y / 14), u = x % 16, v = y % 14, h = hash(i, j, 12), stud = (u === 5 || u === 10) && (v === 4 || v === 9);
    c.px(f.x + x, f.y + y, u === 15 || v === 13 ? P.slate[0] : u === 0 || v === 0 ? P.slate[3] : stud ? P.slate[3] : Math.abs(x + f.x - 184) < 24 && y > 20 ? P.slate[h > 0.5 ? 3 : 2] : h > 0.7 ? P.slate[2] : P.slate[1]);
  }
  // Painted walkway edges
  for (const x of [156, 209]) for (let y = 26; y < f.h - 4; y++) c.rect(f.x - 16 + x, f.y + y, 3, 1, (y >> 2) % 2 ? P.amber[2] : P.amber[3]);
  // Panelled wall with a warning stripe
  for (let y = 0; y < H; y++) for (let x = 0; x < f.w; x++) c.px(f.x + x, top + y, x % 28 === 0 ? P.blue[0] : x % 28 === 1 ? P.blue[3] : y < H * 0.45 ? P.blue[2] : P.blue[1]);
  for (let x = 3; x < f.w; x += 28) for (const y of [12, 52]) { c.px(f.x + x + 1, top + y, P.blue[4]); c.px(f.x + x + 21, top + y, P.blue[4]); }
  c.rect(f.x, top + 31, f.w, 3, P.amber[2]); c.rect(f.x, top + 31, f.w, 1, P.amber[4]); for (let x = 0; x < f.w; x += 10) c.poly([[f.x + x, top + 33], [f.x + x + 4, top + 33], [f.x + x + 6, top + 31], [f.x + x + 2, top + 31]], INK);
  c.rect(f.x, top, f.w, 7, P.stone[1]); c.rect(f.x, top, f.w, 1, P.stone[3]); for (let x = 6; x < f.w; x += 22) c.rect(f.x + x, top + 1, 3, 5, P.stone[0]);
  c.rect(f.x, f.y - 6, f.w, 6, P.night[2]); c.rect(f.x, f.y - 6, f.w, 1, P.slate[3]); c.rect(f.x, f.y, f.w, 4, INK, 80);
  // Bundled cables sagging from the ceiling tray
  ([[24, 96, P.amber], [100, 164, P.crystal], [214, 268, P.breach], [262, 340, P.green]] as const).forEach(([x0, x1, r], n) => { for (let i = 0; i <= 60; i++) { const x = x0 + ((x1 - x0) * i) / 60, y = top + 7 + Math.sin((i / 60) * Math.PI) * (9 + n * 2); c.rect(x, y, 2, 2, r[2]); c.px(x, y, r[3]); c.px(x, y + 2, INK); } });
  // The scope: a great round screen of the night's traffic
  const sx = 190, sy = top + 32; c.ellipse(sx, sy, 34, 28, INK); c.ellipse(sx, sy, 33, 27, P.stone[2]); c.ellipse(sx - 1, sy - 1, 31, 25, P.stone[4]); c.ellipse(sx, sy, 29, 23, INK); c.ellipse(sx, sy, 28, 22, P.night[0]);
  for (let y = -22; y <= 22; y++) for (let x = -28; x <= 28; x++) if ((x / 27) ** 2 + (y / 21) ** 2 < 1) { if (x % 9 === 0 || y % 8 === 0) c.px(sx + x, sy + y, P.crystal[0]); else if (hash(x, y, 14) > 0.95) c.px(sx + x, sy + y, P.crystal[hash(x, y, 15) > 0.6 ? 3 : 2]); }
  for (let i = -3; i <= 3; i++) { c.rect(sx + i * 7 - 1, sy + 9, 2, 2, P.breach[2]); c.px(sx + i * 7 - 1, sy + 9, P.breach[4]); }
  for (const [x, y] of [[-26, -18], [26, -18], [-26, 18], [26, 18]] as const) c.rect(sx + x, sy + y, 2, 2, P.stone[1]);
  // Window on the night sea, with the dish outside
  c.rect(52, top + 12, 22, 17, INK); c.rect(53, top + 13, 20, 15, P.blue[0]); c.rect(53, top + 23, 20, 5, P.water[1]); c.rect(56, top + 25, 7, 1, P.water[3]); c.px(58, top + 16, P.amber[4]); c.px(69, top + 15, P.white); c.ellipse(66, top + 21, 4, 3, P.stone[3]); c.rect(66, top + 23, 1, 4, P.stone[2]);
  // Cables across the floor, one of them too bright
  ([[P.amber, 34, 24, 118], [P.crystal, 200, 34, 100], [P.breach, 318, 24, -60]] as const).forEach(([r, x0, y0, n]) => { for (let i = 0; i < Math.abs(n); i++) { const x = x0 + Math.sign(n) * i, y = f.y + y0 + Math.sin(i / 9) * 4 + i * 0.08; c.rect(x, y + 1, 2, 2, INK, 90); c.rect(x, y, 2, 2, r[2]); if (i % 3 === 0) c.px(x, y, r[4]); } });
  exit(c, l, P.blue); shadowUnder(c, l); return c;
}
const lights = (c: Canvas, x: number, y: number, cols: number, rows: number, f: number): void => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h = hash(i + f * 7, j, x); c.rect(x + i * 4, y + j * 4, 2, 2, h > 0.75 ? P.amber[3] : h > 0.35 ? P.crystal[2] : P.night[3]); } };
function scopedesk(f: number): Canvas { const c = new Canvas(84, 34); c.poly([[8, 8], [76, 8], [80, 17], [4, 17]], P.stone[3]); c.rect(4, 17, 76, 15, P.blue[1]); c.rect(4, 17, 76, 2, P.blue[3]); c.rect(4, 29, 76, 3, P.blue[0]); for (let i = 0; i < 4; i++) { c.ellipse(16 + i * 17, 13, 3, 3, P.night[2]); c.line(16 + i * 17, 13, 16 + i * 17 + (i % 2 ? 2 : -2), 11, P.amber[3]); } for (let i = 0; i < 9; i++) c.rect(10 + i * 7, 22, 4, 3, (i + f) % 3 ? P.crystal[2] : P.amber[3]); c.rect(66, 4, 7, 6, P.white); c.rect(67, 5, 4, 3, P.amber[1]); return c.outline(); }
function namefile(): Canvas { const c = new Canvas(46, 54); c.rect(3, 4, 40, 48, P.wood[2]); c.rect(3, 4, 40, 2, P.wood[4]); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = 5 + i * 13, y = 8 + j * 10; c.rect(x, y, 11, 8, P.wood[3]); c.rect(x, y, 11, 1, P.wood[4]); c.rect(x + 2, y + 2, 7, 3, P.white); c.rect(x + 4, y + 6, 3, 1, P.amber[3]); } c.poly([[18, 26], [29, 26], [31, 36], [16, 36]], P.wood[4]); for (let i = 0; i < 4; i++) c.rect(18 + i * 3, 21, 2, 6, i === 2 ? P.breach[2] : P.white); return c.outline(); }
function masterclock(): Canvas { const c = new Canvas(32, 64); c.rect(4, 4, 24, 58, P.stone[2]); c.rect(4, 4, 24, 2, P.stone[4]); c.rect(24, 6, 4, 56, P.stone[1]); c.ellipse(15, 17, 9, 9, INK); c.ellipse(15, 17, 8, 8, P.white); c.line(15, 17, 15, 11, INK); c.line(15, 17, 20, 19, INK); c.px(15, 17, P.red[2]); for (let i = 0; i < 12; i++) c.px(15 + Math.cos((i * Math.PI) / 6) * 7, 17 + Math.sin((i * Math.PI) / 6) * 7, P.stone[0]); c.rect(7, 30, 16, 8, P.night[0]); c.rect(9, 32, 3, 4, P.red[3]); c.rect(13, 32, 3, 4, P.red[3]); c.rect(18, 32, 3, 4, P.red[3]); for (let i = 0; i < 4; i++) c.rect(8, 43 + i * 4, 14, 1, P.stone[0]); return c.outline(); }
function dishrack(f: number): Canvas { const c = new Canvas(40, 60); c.rect(4, 14, 32, 44, P.night[2]); c.rect(4, 14, 32, 2, P.night[4]); c.rect(7, 18, 26, 13, P.night[0]); lights(c, 9, 20, 6, 3, f); c.rect(7, 34, 26, 20, P.slate[1]); c.ellipse(20, 44, 7, 7, P.night[1]); c.line(20, 44, 20 + (f ? 4 : -3), 39, P.amber[3]); for (let i = 0; i < 5; i++) c.rect(14 + i * 3, 36, 1, 2, P.white); c.poly([[10, 3], [30, 3], [24, 11], [16, 11]], P.stone[3]); c.rect(19, 10, 3, 5, P.stone[1]); c.ellipse(20, 3, 2, 2, P.red[2]); return c.outline(); }
function portcard(): Canvas { const c = new Canvas(32, 38); c.rect(3, 4, 26, 32, P.cream[3]); c.rect(3, 4, 26, 7, P.blue[2]); c.rect(6, 6, 14, 2, P.white); for (let i = 0; i < 5; i++) { c.rect(6, 14 + i * 4, 3, 2, [P.crystal, P.amber, P.red, P.blue, P.green][i]![2]); c.rect(11, 14 + i * 4, 14 - (i % 3) * 3, 1, P.stone[1]); } c.rect(13, 1, 6, 5, P.amber[2]); return c.outline(); }
function leaseboard(): Canvas { const c = new Canvas(46, 38); c.rect(2, 2, 42, 34, P.wood[2]); c.rect(4, 4, 38, 30, P.night[1]); c.rect(22, 5, 1, 28, P.stone[3]); for (const x of [6, 25]) for (let i = 0; i < 5; i++) { c.rect(x, 7 + i * 5, 5, 3, P.white); c.rect(x + 7, 7 + i * 5, 7, 3, (x === 6 ? i === 3 : i === 3) ? P.amber[3] : P.crystal[2]); } return c.outline(); }
/** It gives nothing away until the player has named it. */
function teaurn(state: 'calm' | 'caught' | 'cut'): Canvas {
  const cut = state === 'cut', r = state === 'caught' ? P.breach : P.crystal, wire = state === 'caught' ? P.breach[2] : P.blue[3];
  const c = new Canvas(44, 52); c.rect(3, 34, 38, 6, P.wood[4]); c.rect(5, 40, 34, 10, P.wood[2]); c.rect(8, 42, 12, 6, P.wood[1]); c.rect(24, 42, 12, 6, P.wood[1]);
  c.rect(12, 10, 19, 22, P.amber[2]); c.rect(12, 10, 5, 22, P.amber[4]); c.rect(26, 10, 5, 22, P.amber[1]); c.rect(10, 8, 23, 3, P.amber[3]); c.ellipse(21.5, 7, 7, 3, P.amber[2]); c.rect(20, 1, 3, 4, P.wood[1]); c.rect(9, 31, 25, 3, P.amber[1]);
  c.rect(16, 15, 11, 7, INK); c.rect(17, 16, 9, 5, cut ? P.night[2] : r[1]); if (!cut) { c.rect(18, 17, 2, 2, r[4]); c.rect(23, 17, 2, 2, r[4]); } else c.rect(18, 18, 7, 1, P.crystal[3]);
  c.rect(20, 25, 3, 4, P.stone[1]); c.rect(19, 24, 5, 1, P.stone[4]); c.rect(34, 29, 5, 5, P.white); c.rect(35, 30, 3, 1, P.amber[1]); c.rect(4, 30, 5, 4, P.white);
  if (cut) { c.line(33, 38, 40, 46, P.stone[4]); c.rect(38, 46, 4, 3, P.blue[3]); } else { c.line(32, 24, 38, 21, wire); c.line(38, 21, 41, 12, wire); c.line(41, 12, 41, 1, wire); } return c.outline();
}
function callbox(f: number): Canvas { const c = new Canvas(68, 56); c.rect(4, 4, 60, 28, P.wood[2]); c.rect(4, 4, 60, 2, P.wood[4]); c.rect(8, 8, 52, 21, P.night[1]); for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { c.rect(11 + i * 6, 11 + j * 6, 3, 3, INK); c.px(12 + i * 6, 12 + j * 6, P.stone[4]); } const plug = (x0: number, y0: number, x1: number, y1: number, r: Ramp) => { for (let i = 0; i <= 20; i++) { const t = i / 20; c.rect(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 9, 2, 1, r[2]); } c.rect(x0 - 1, y0 - 1, 4, 4, r[3]); c.rect(x1 - 1, y1 - 1, 4, 4, r[3]); }; plug(12, 12, 36, 18, P.red); plug(24, 24, 54, 12, P.crystal); c.poly([[4, 32], [64, 32], [66, 40], [2, 40]], P.wood[4]); c.rect(4, 40, 60, 14, P.wood[2]); c.rect(4, 51, 60, 3, P.wood[1]); c.ellipse(16, 35, 5, 3, P.night[2]); c.ellipse(16, 34, 3, 2, P.stone[2]); for (let i = 0; i < 3; i++) c.rect(34 + i * 9, 34, 6, 4, i === f ? P.amber[3] : [P.crystal, P.amber, P.breach][i]![1]); return c.outline(); }
function ticketprinter(): Canvas { const c = new Canvas(48, 40); c.rect(4, 14, 40, 18, P.red[2]); c.rect(4, 14, 40, 2, P.red[4]); c.rect(4, 28, 40, 4, P.red[1]); c.rect(7, 32, 5, 6, P.stone[1]); c.rect(36, 32, 5, 6, P.stone[1]); c.rect(10, 18, 22, 3, INK); c.poly([[12, 19], [30, 19], [32, 36], [14, 36]], P.white); for (let i = 0; i < 4; i++) c.rect(16, 23 + i * 3, 12 - (i % 2) * 4, 1, P.stone[1]); c.ellipse(24, 9, 9, 6, P.stone[3]); c.ellipse(24, 9, 3, 2, P.stone[0]); c.rect(36, 18, 4, 3, P.crystal[3]); c.rect(36, 23, 4, 3, P.amber[3]); return c.outline(); }
function mastbox(f: number): Canvas { const c = new Canvas(42, 60); c.rect(19, 4, 3, 26, P.stone[2]); c.rect(9, 9, 23, 1, P.stone[4]); for (const [x, r] of [[f ? 11 : 8, P.red], [f ? 29 : 32, P.red]] as const) { c.ellipse(x, 10, 3, 3, r[2]); c.px(x - 1, 9, r[4]); } c.poly([[21, 2], [32, 5], [21, 7]], P.amber[2]); c.rect(4, 28, 34, 28, P.blue[2]); c.rect(4, 28, 34, 2, P.blue[4]); c.rect(34, 30, 4, 26, P.blue[0]); c.rect(7, 32, 24, 11, P.night[0]); for (let i = 0; i < 22; i++) c.px(8 + i, 37 + Math.sin((i + f * 3) / 2.5) * 3, P.crystal[3]); lights(c, 9, 47, 6, 2, f); return c.outline(); }
function cablecoil(): Canvas { const c = new Canvas(36, 26); for (let i = 0; i < 3; i++) { c.ellipse(17, 18 - i * 4, 14 - i, 5, P.amber[1]); c.ellipse(17, 17 - i * 4, 14 - i, 5, P.amber[2]); c.ellipse(17, 16 - i * 4, 12 - i, 3, P.amber[3]); } c.ellipse(17, 8, 6, 2, P.night[1]); c.rect(28, 17, 6, 2, P.amber[2]); c.rect(32, 16, 3, 4, P.stone[3]); return c.outline(); }
function crates(): Canvas { const c = new Canvas(42, 36); const box = (x: number, y: number, w: number, h: number, r: Ramp) => { c.rect(x, y, w, h, INK); c.rect(x + 1, y + 1, w - 2, h - 2, r[2]); c.rect(x + 1, y + 1, w - 2, 2, r[4]); c.rect(x + 3, y + 6, w - 6, 2, r[1]); c.rect(x + w / 2 - 3, y + h - 7, 6, 4, P.white); }; box(3, 15, 20, 18, P.wood); box(22, 17, 17, 16, P.slate); box(10, 2, 18, 14, P.brick); return c.outline(); }

export function evidenceRoom(l: RoomLayout): Canvas {
  const H = 70, c = shell(l, H, P.brick), f = l.floor, top = f.y - H;
  // Warm parquet, laid in pairs that turn as they go
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const i = Math.floor(x / 16), j = Math.floor(y / 16), turn = (i + j) % 2, u = turn ? y % 16 : x % 16, v = turn ? x % 16 : y % 16, h = hash(i * 3 + Math.floor(v / 8), j, 31 + turn);
    c.px(f.x + x, f.y + y, v % 8 === 7 ? P.wood[1] : u === 15 ? P.wood[1] : v % 8 === 0 ? P.wood[3] : hash(Math.floor(u / 5), v + j * 16, i) > 0.86 ? P.wood[3] : h > 0.55 ? '#ac7043' : P.wood[2]);
  }
  // A long green runner with a gold edge
  for (let y = 18; y < f.h; y++) for (let x = -20; x < 20; x++) c.px(184 + x, f.y + y, Math.abs(x + 0.5) > 18 ? P.green[0] : Math.abs(x + 0.5) > 16 || y < 21 ? P.amber[2] : (Math.abs(x) + y) % 12 === 0 ? P.green[3] : (x + y) % 2 ? P.green[1] : P.green[2]);
  // Green wall, timber posts and a shelf rail
  for (let y = 0; y < H; y++) for (let x = 0; x < f.w; x++) c.px(f.x + x, top + y, y > 48 ? (x % 14 === 0 ? P.wood[0] : x % 14 === 1 ? P.wood[3] : P.wood[1]) : (x % 12 === 6 && y % 10 === 4) || (x % 12 === 0 && y % 10 === 9) ? P.green[2] : P.green[1]);
  c.rect(f.x, top + 47, f.w, 3, P.wood[3]); c.rect(f.x, top + 47, f.w, 1, P.wood[4]); c.rect(f.x, top, f.w, 5, P.wood[2]); c.rect(f.x, top + 4, f.w, 1, P.wood[0]); c.rect(f.x, f.y, f.w, 4, INK, 80);
  for (const x of [58, 118, 214, 296]) { c.rect(f.x + x, top, 6, H, P.wood[2]); c.rect(f.x + x, top, 1, H, P.wood[4]); c.rect(f.x + x + 5, top, 1, H, P.wood[0]); }
  // Clocks that cannot agree
  const dial = (x: number, y: number, r: number, k: Ramp, hour: number, minute: number) => { c.ellipse(x, y, r + 2, r + 2, INK); c.ellipse(x, y, r + 1, r + 1, k[2]); c.ellipse(x - 1, y - 1, r, r, k[4]); c.ellipse(x, y, r - 1, r - 1, P.white); const arm = (turn: number, n: number, ink: string) => c.line(x, y, x + Math.sin(turn * Math.PI * 2) * n, y - Math.cos(turn * Math.PI * 2) * n, ink); arm(hour / 12, r * 0.45, INK); arm(minute / 60, r * 0.75, P.red[1]); };
  ([[30, 18, 8, P.amber, 1, 47], [50, 32, 5, P.blue, 9, 10], [94, 16, 6, P.red, 3, 47], [92, 36, 8, P.crystal, 6, 25], [112, 27, 5, P.purple, 11, 0], [128, 40, 4, P.amber, 4, 40], [340, 17, 7, P.purple, 8, 20], [326, 33, 5, P.amber, 12, 35]] as const).forEach(([x, y, r, k, h, m]) => dial(x, top + y, r, k, h, m));
  // The tower clock's own face, lit from behind and stopped at 02:47
  const cx = 184, cy = top + 31; c.ellipse(cx, cy, 31, 31, INK); c.ellipse(cx, cy, 30, 30, P.amber[1]); c.ellipse(cx - 1, cy - 1, 29, 29, P.amber[3]); c.ellipse(cx, cy, 26, 26, P.wood[0]); c.ellipse(cx, cy, 25, 25, P.amber[4]); c.ellipse(cx - 2, cy - 3, 19, 18, P.white);
  for (let i = 0; i < 60; i++) { const t = (i / 60) * Math.PI * 2, big = i % 5 === 0; for (let n = big ? 19 : 23; n < 24; n++) c.px(cx + Math.sin(t) * n, cy - Math.cos(t) * n, INK); if (i % 15 === 0) c.rect(Math.round(cx + Math.sin(t) * 20) - 1, Math.round(cy - Math.cos(t) * 20) - 1, 3, 3, P.brick[1]); }
  for (const [turn, n, w] of [[(2 + 47 / 60) / 12, 12, 3], [47 / 60, 19, 2]] as const) for (let i = -3; i <= n; i++) c.rect(Math.round(cx + Math.sin(turn * Math.PI * 2) * i) - 1, Math.round(cy - Math.cos(turn * Math.PI * 2) * i) - 1, w, w, n > 15 ? P.red[1] : INK);
  c.ellipse(cx, cy, 2, 2, P.amber[2]);
  const cog = (x: number, y: number, r: number, k: Ramp) => { for (let i = 0; i < 8; i++) c.rect(Math.round(x + Math.cos(i * Math.PI / 4) * r) - 1, Math.round(y + Math.sin(i * Math.PI / 4) * r) - 1, 3, 3, k[1]); c.ellipse(x, y, r - 1, r - 1, k[1]); c.ellipse(x - 1, y - 1, r - 2, r - 2, k[3]); c.ellipse(x, y, 2, 2, INK); };
  cog(148, top + 55, 7, P.amber); cog(161, top + 61, 5, P.stone); cog(220, top + 56, 7, P.stone); cog(208, top + 62, 5, P.amber);
  // A gap in the roof lets the grove in
  for (const [x, y, r] of [[8, 4, 9], [20, 2, 7], [324, 3, 8], [332, 1, 6]] as const) c.ball(f.x + x, top + y, r, r * 0.7, P.amber, x);
  for (let i = 0; i < 64; i++) { const x = f.x + 4 + hash(i, 1, 40) * (f.w - 12), y = f.y + 12 + hash(i, 2, 41) * (f.h - 20), k = [P.amber, P.red, P.brick][i % 3]!; if (Math.abs(x - 184) < 22) continue; c.rect(x, y + 1, 3, 1, P.wood[0], 120); c.rect(x, y, 3, 1, k[2]); c.px(x + 1, y - 1, k[3]); }
  // Chalk marks round things nobody may move, and the cart's line to the door
  for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; if (i % 4 < 3) c.px(150 + Math.cos(t) * 9, f.y + 104 + Math.sin(t) * 5, P.white); } c.rect(148, f.y + 103, 4, 2, P.amber[3]); c.rect(149, f.y + 102, 2, 1, P.amber[4]); c.rect(158, f.y + 98, 7, 6, P.amber[2]); c.rect(159, f.y + 99, 5, 4, P.amber[4]); c.rect(161, f.y + 100, 1, 2, INK);
  for (let x = 62; x < 164; x += 6) c.rect(x, f.y + 121, 4, 1, P.red[2]);
  exit(c, l, P.green); shadowUnder(c, l); return c;
}
function boxshelf(): Canvas { const c = new Canvas(60, 66); c.rect(3, 3, 54, 61, P.wood[1]); c.rect(3, 3, 54, 2, P.wood[4]); const k = [P.cream, P.brick, P.green, P.cream, P.blue, P.sand]; for (let j = 0; j < 4; j++) { c.rect(6, 7 + j * 14, 48, 12, P.night[0]); let x = 7; for (let i = 0; i < 3; i++) { const w = 13 + Math.floor(hash(i, j, 5) * 4), h = 9 + (hash(i, j, 6) > 0.5 ? 1 : 0), r = k[Math.floor(hash(i, j, 7) * 6)]!, y = 19 + j * 14 - h; if (x + w > 54) break; c.rect(x, y, w - 1, h, r[2]); c.rect(x, y, w - 1, 2, r[3]); c.rect(x + 3, y + 4, 7, 4, P.white); c.rect(x + 4, y + 5, 4, 1, P.stone[0]); if ((i + j) % 3 === 0) { c.px(x + w - 3, y + 3, P.breach[2]); c.rect(x + w - 4, y + 4, 2, 3, P.breach[2]); } x += w; } } return c.outline(); }
function notestand(): Canvas { const c = new Canvas(34, 46); c.rect(15, 22, 4, 18, P.wood[2]); c.rect(9, 39, 16, 4, P.wood[1]); c.rect(9, 39, 16, 1, P.wood[3]); c.poly([[3, 17], [30, 17], [27, 25], [6, 25]], P.wood[3]); c.rect(4, 6, 13, 14, P.white); c.rect(17, 6, 13, 14, P.cream[3]); c.rect(16, 6, 1, 14, P.stone[2]); c.ellipse(10, 11, 3, 3, P.stone[1]); c.ellipse(10, 11, 2, 2, P.white); c.line(10, 11, 10, 9, INK); for (let i = 0; i < 4; i++) { c.rect(19, 9 + i * 3, 9 - (i % 2) * 3, 1, P.stone[1]); } c.rect(6, 16, 9, 1, P.stone[1]); c.line(27, 3, 23, 13, P.amber[2]); c.px(23, 14, INK); return c.outline(); }
function storyboard(told: boolean): Canvas {
  const c = new Canvas(84, 54); c.rect(2, 2, 80, 50, P.wood[2]); c.rect(2, 2, 80, 2, P.wood[4]); c.rect(5, 6, 74, 43, P.sand[1]); for (let i = 0; i < 90; i++) c.px(5 + hash(i, 1, 51) * 73, 6 + hash(i, 2, 51) * 42, P.sand[0]);
  const spots: [number, number][] = [[9, 9], [27, 11], [45, 8], [63, 11], [63, 31], [45, 29], [27, 32], [9, 30]];
  spots.forEach(([x, y], i) => { const n = spots[i + 1]; if (n && (told || i < 2)) for (const d of [0, 1]) c.line(x + 6, y + 1 + d, n[0] + 6, n[1] + 1 + d, told ? P.crystal[1] : P.breach[2]); });
  spots.forEach(([x, y], i) => { c.rect(x + 1, y + 1, 13, 14, P.wood[0], 110); c.rect(x, y, 13, 14, i % 3 === 1 ? P.cream[3] : P.white); const k = [P.amber, P.red, P.stone, P.amber, P.pink, P.crystal, P.purple, P.brick][i]!; c.rect(x + 2, y + 3, 9, 6, k[1]); c.rect(x + 4, y + 4, 4, 3, k[3]); c.rect(x + 2, y + 11, 8 - (i % 3) * 2, 1, P.stone[1]); c.rect(x + 5, y, 3, 2, told ? P.crystal[2] : P.breach[2]); });
  return c.outline();
}
function pagecase(): Canvas { const c = new Canvas(34, 50); c.rect(4, 30, 26, 17, P.wood[2]); c.rect(4, 30, 26, 2, P.wood[4]); c.rect(8, 35, 18, 8, P.wood[1]); c.rect(12, 37, 10, 4, P.amber[2]); c.rect(5, 4, 24, 26, P.blue[0]); c.rect(9, 8, 16, 20, P.white); c.rect(9, 8, 16, 2, P.breach[3]); for (let i = 0; i < 5; i++) c.rect(11, 13 + i * 3, 12 - (i % 3) * 3, 1, i === 2 || i === 3 ? P.breach[2] : P.stone[1]); c.line(6, 24, 14, 5, P.blue[4], 150); c.line(8, 25, 17, 5, P.blue[4], 110); c.rect(5, 4, 24, 1, P.stone[4]); c.rect(5, 4, 1, 26, P.stone[3]); c.rect(28, 4, 1, 26, P.stone[1]); return c.outline(); }
function clockbench(f: number): Canvas {
  const c = new Canvas(82, 54); c.rect(4, 28, 74, 10, P.wood[3]); c.rect(4, 28, 74, 2, P.wood[4]); c.rect(6, 38, 70, 4, P.wood[1]); c.rect(8, 42, 7, 10, P.wood[2]); c.rect(67, 42, 7, 10, P.wood[2]); c.rect(22, 40, 38, 7, P.wood[2]); c.rect(38, 43, 6, 2, P.amber[3]);
  // Three paper tapes running between brass rollers
  for (let i = 0; i < 3; i++) { const y = 7 + i * 7; c.rect(10, y, 48, 4, P.white); for (let k = 0; k < 6; k++) c.rect(13 + k * 8 + ((i * 3 + f * (i + 1)) % 5), y + 1, 2, 2, [P.crystal, P.breach, P.amber][i]![2]); }
  for (const x of [7, 56]) { c.rect(x, 4, 5, 24, P.amber[2]); c.rect(x, 4, 1, 24, P.amber[4]); c.rect(x - 1, 3, 7, 2, P.amber[3]); c.rect(x - 1, 26, 7, 2, P.amber[1]); } c.rect(33, 5, 2, 23, P.red[2]);
  c.ellipse(69, 20, 7, 7, P.amber[2]); c.ellipse(69, 20, 5, 5, P.white); c.line(69, 20, 69, 16, INK); c.line(69, 20, f ? 72 : 71, f ? 20 : 22, P.red[1]); c.rect(66, 11, 7, 2, P.amber[3]); c.rect(14, 31, 14, 5, P.cream[3]); c.rect(48, 32, 9, 1, P.stone[4]); c.rect(56, 31, 5, 3, P.red[2]); return c.outline();
}
function memcase(f: number): Canvas {
  const c = new Canvas(66, 62); c.rect(4, 4, 58, 42, P.wood[2]); c.rect(4, 4, 58, 2, P.wood[4]); c.rect(8, 9, 50, 33, P.night[0]); c.rect(4, 46, 58, 14, P.wood[2]); c.rect(4, 46, 58, 2, P.wood[4]); c.rect(9, 50, 20, 7, P.wood[1]); c.rect(37, 50, 20, 7, P.wood[1]); c.rect(17, 53, 4, 2, P.amber[3]); c.rect(45, 53, 4, 2, P.amber[3]);
  // A little family tree of glowing jars
  const jars: [number, number, Ramp, number][] = [[32, 11, P.amber, -1], [20, 21, P.crystal, 0], [44, 21, P.crystal, 0], [14, 32, P.breach, 1], [26, 32, P.breach, 1], [38, 32, P.crystal, 2], [50, 32, P.crystal, 2]];
  for (const [x, y, , up] of jars) if (up >= 0) c.line(x + 2, y, jars[up]![0] + 2, jars[up]![1] + 6, P.amber[1]);
  jars.forEach(([x, y, r], i) => { c.rect(x, y + 1, 6, 7, r[1]); c.rect(x + 1, y + 2, 4, 5, r[(i + f) % 3 ? 2 : 3]); c.px(x + 1, y + 2, r[4]); c.rect(x + 1, y, 4, 1, P.stone[3]); });
  c.line(9, 40, 22, 10, P.blue[3], 90); return c.outline();
}
function urntrolley(f: number): Canvas {
  const c = new Canvas(42, 56); c.blit(teaurn('cut'), -1, 0); for (let y = 34; y < 56; y++) for (let x = 0; x < 42; x++) c.clear(x, y);
  c.rect(17, 17, 7, 3, P.night[2]); for (let i = 0; i < 3; i++) if (i <= f + 1) c.rect(17 + i * 3, 18, 2, 2, P.crystal[3]);
  c.rect(3, 34, 36, 3, P.stone[3]); c.rect(3, 34, 36, 1, P.stone[4]); c.rect(5, 37, 2, 13, P.stone[1]); c.rect(35, 37, 2, 13, P.stone[1]); c.rect(5, 46, 32, 2, P.stone[2]); for (const x of [6, 36]) { c.ellipse(x, 52, 2, 2, INK); c.px(x, 52, P.stone[3]); } c.rect(26, 27, 11, 7, P.amber[3]); c.rect(27, 28, 9, 1, P.amber[4]); c.rect(28, 30, 7, 1, INK); return c.outline();
}
function bookcart(): Canvas { const c = new Canvas(46, 40); c.rect(5, 13, 36, 4, P.amber[2]); c.rect(5, 13, 36, 1, P.amber[4]); c.rect(5, 26, 36, 4, P.amber[2]); c.rect(5, 26, 36, 1, P.amber[4]); for (const x of [5, 39]) c.rect(x, 8, 2, 24, P.amber[1]); [P.red, P.blue, P.green, P.purple, P.cream].forEach((r, i) => { const h = 6 + (i % 3); c.rect(9 + i * 5, 13 - h, 4, h, r[2]); c.rect(9 + i * 5, 13 - h, 1, h, r[3]); }); c.rect(10, 22, 14, 4, P.brick[2]); c.rect(12, 19, 14, 3, P.jade[2]); c.rect(28, 21, 9, 5, P.white); c.rect(28, 22, 7, 1, P.stone[1]); for (const x of [10, 36]) { c.ellipse(x, 34, 4, 4, INK); c.ellipse(x, 34, 3, 3, P.stone[2]); c.px(x, 34, P.amber[3]); } c.rect(35, 36, 3, 1, P.breach[2]); return c.outline(); }
function paperstack(): Canvas { const c = new Canvas(44, 34); const pile = (x: number, base: number, n: number, w: number) => { for (let i = 0; i < n; i++) { const y = base - i * 3, dx = Math.round(hash(i, x) * 3); c.rect(x + dx, y, w, 3, i % 4 === 2 ? P.brick[3] : P.white); c.rect(x + dx, y + 2, w, 1, P.cream[1]); } }; pile(4, 26, 7, 16); pile(22, 28, 4, 17); c.rect(25, 13, 11, 6, P.amber[2]); c.rect(25, 13, 11, 1, P.amber[4]); c.rect(28, 9, 5, 4, P.wood[2]); return c.outline(); }
function amberleaf(): Canvas { const c = new Canvas(6, 5); c.rect(1, 1, 4, 2, P.amber[2]); c.px(2, 0, P.amber[3]); c.px(3, 3, P.amber[1]); c.px(1, 1, P.amber[4]); return c; }

export function vaultRoom(l: RoomLayout): Canvas {
  const H = 74, c = shell(l, H, P.stone), f = l.floor, top = f.y - H, cx = 184, cy = f.y + 66;
  // Steel floor plates, with rings of light spreading from where LODE looks
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const X = f.x + x, Y = f.y + y, r = Math.hypot((X - cx) / 1.5, Y - cy), seam = x % 28 === 0 || y % 22 === 0, stud = (x % 28 === 3 || x % 28 === 25) && (y % 22 === 3 || y % 22 === 19), h = hash(Math.floor(x / 28), Math.floor(y / 22), 61);
    const ring = Math.abs(r - 30) < 1.2 || Math.abs(r - 58) < 1.2;
    c.px(X, Y, ring ? P.purple[3] : r < 29 ? (r > 25 ? P.night[2] : (x + y) % 4 === 0 ? P.night[4] : P.night[3]) : stud ? P.slate[4] : seam ? P.night[2] : y % 22 === 1 ? P.slate[2] : h > 0.6 ? P.slate[1] : P.slate[0]);
  }
  // Ribbed steel wall, vaulted at the middle
  for (let y = 0; y < H; y++) for (let x = 0; x < f.w; x++) {
    const rib = x % 24, v = rib === 0 ? 0 : rib === 1 ? 3 : rib > 21 ? 0 : y > 54 ? 0 : 1; c.px(f.x + x, top + y, (y === 54 ? P.slate[3] : P.slate[v as 0]));
    if (rib === 12 && y % 13 === 6) { c.px(f.x + x, top + y, P.slate[3]); c.px(f.x + x + 1, top + y + 1, P.night[1]); }
  }
  c.rect(f.x, top, f.w, 5, P.stone[1]); c.rect(f.x, top + 4, f.w, 1, P.stone[0]); c.rect(f.x, top, f.w, 1, P.stone[3]); c.rect(f.x, f.y, f.w, 4, INK, 90);
  for (let i = 0; i < f.w; i += 12) c.poly([[f.x + i, top + H - 1], [f.x + i + 5, top + H - 1], [f.x + i + 9, top + H - 5], [f.x + i + 4, top + H - 5]], P.amber[2]);
  // The niche the eye sits in, with bundles of cable feeding it
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x0 = cx + s * (54 + i * 3), k = [P.crystal, P.purple, P.amber, P.breach, P.blue][i]!; c.rect(x0, top + 5, 2, 20 + i * 7, k[1]); c.rect(x0, top + 5, 1, 20 + i * 7, k[2]); c.line(x0, top + 25 + i * 7, cx + s * 40, top + 38 + i * 4, k[1]); c.line(x0, top + 24 + i * 7, cx + s * 40, top + 37 + i * 4, k[2]); }
  c.ellipse(cx, top + 37, 50, 37, INK); c.ellipse(cx, top + 37, 48, 35, P.stone[1]); c.ellipse(cx - 1, top + 36, 46, 33, P.stone[2]); c.ellipse(cx, top + 37, 42, 30, P.night[0]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = Math.round(cx + Math.cos(a) * 45), y = Math.round(top + 37 + Math.sin(a) * 32); c.rect(x - 1, y - 1, 3, 3, P.stone[0]); c.px(x - 1, y - 1, P.stone[4]); }
  // Drawer fronts climbing the right-hand wall, and gauges on the left
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = 266 + i * 11, y = top + 9 + j * 10; c.rect(x, y, 10, 9, INK); c.rect(x + 1, y + 1, 8, 7, P.stone[1]); c.rect(x + 1, y + 1, 8, 1, P.stone[3]); c.rect(x + 3, y + 5, 4, 1, P.amber[2]); c.px(x + 7, y + 3, P.crystal[3]); }
  for (const [x, a] of [[96, 0.7], [116, 2.4]] as const) { c.ellipse(x, top + 20, 8, 8, INK); c.ellipse(x, top + 20, 7, 7, P.amber[2]); c.ellipse(x, top + 20, 5, 5, P.white); c.line(x, top + 20, x + Math.cos(a) * 4, top + 20 - Math.sin(a) * 4, P.breach[1]); }
  c.rect(92, top + 34, 30, 4, INK); c.rect(92, top + 35, 30, 2, P.crystal[1]); c.rect(92, top + 35, 18, 2, P.crystal[3]);
  // Breach crystal pushing through the seams
  for (const [x, y, w, h, k] of [[22, top + H, 9, 22, P.breach], [31, top + H, 7, 13, P.purple], [346, top + H, 9, 26, P.breach], [338, top + H, 6, 12, P.purple], [140, top + H - 1, 6, 11, P.breach], [229, top + H - 1, 6, 13, P.breach]] as const) crystalShape(c, x, y, w, h, k);
  // Red veins creeping over the floor from the eye, and the cart's painted line
  for (const [x0, dir, n] of [[150, -1, 52], [218, 1, 58], [168, -1, 26], [203, 1, 30]] as const) { let x = x0, y = f.y + 5; for (let i = 0; i < n; i++) { x += dir * (hash(i, x0, 62) > 0.35 ? 1 : 0); y += hash(i, x0, 63) > 0.45 ? 1 : 0; c.px(x, y, P.breach[2]); c.px(x, y + 1, P.breach[0]); if (i % 13 === 7) for (let j = 1; j < 6; j++) c.px(x + dir * j, y - (j >> 1), P.breach[1]); } }
  for (let x = 62; x < 164; x += 6) c.rect(x, f.y + 121, 4, 1, P.red[2]);
  exit(c, l, P.crystal); shadowUnder(c, l); return c;
}
/** LODE itself: a great lens in a ring of lamps. */
export function lodeEye(f: number, well: boolean): Canvas {
  const c = new Canvas(88, 66), cx = 44, cy = 33, k = well ? P.crystal : P.breach;
  c.ellipse(cx, cy, 41, 30, INK); c.ellipse(cx, cy, 39, 28, P.night[1]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, on = (i + f * 2) % 4 < 2; c.rect(Math.round(cx + Math.cos(a) * 36) - 1, Math.round(cy + Math.sin(a) * 25) - 1, 2, 2, on ? k[3] : k[0]); }
  // The white of the eye narrows when something else is looking out of it
  const open = well ? 18 : 13; for (let x = -32; x <= 32; x++) { const h = Math.round(open * Math.cos((x / 33) * (Math.PI / 2))); c.rect(cx + x, cy - h, 1, h * 2 + 1, well ? P.white : P.breach[4]); c.px(cx + x, cy - h, well ? P.stone[2] : P.breach[1]); c.px(cx + x, cy + h, well ? P.stone[3] : P.breach[3]); }
  const dx = well ? 0 : f ? 3 : -2, r = 13; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r || Math.abs(y) > open * Math.cos(((x + dx) / 33) * (Math.PI / 2))) continue; const ray = Math.floor((Math.atan2(y, x) * 14) / Math.PI) & 1; c.px(cx + dx + x, cy + y, d > r - 1.2 ? INK : d < 5.5 ? INK : d < 7 ? k[4] : ray ? k[2] : k[1]); }
  if (!well) c.rect(cx + dx - 1, cy - 9, 3, 19, INK);
  c.rect(cx + dx - 7, cy - 7, 4, 3, P.white); c.px(cx + dx + 5, cy + 5, P.white);
  if (!well) for (const [x, y] of [[-28, 2], [-24, 4], [27, -2], [23, 3]] as const) c.line(cx + x, cy + y, cx + x * 0.55, cy + y * 0.4, P.breach[2]);
  return c;
}
/** CAVE-IN, as far as anyone has ever seen it: a stolen screen, wedged in breach crystal, winking. */
export function caveIn(): Canvas {
  const c = new Canvas(76, 50);
  for (const [x, w, h, r] of [[8, 11, 25, P.purple], [18, 13, 38, P.breach], [58, 13, 40, P.breach], [68, 11, 24, P.purple], [30, 12, 46, P.breach], [47, 11, 43, P.purple]] as const) crystalShape(c, x, 47, w, h, r);
  c.rect(15, 17, 46, 27, INK); c.rect(16, 18, 44, 25, P.night[2]); c.rect(16, 18, 44, 1, P.night[4]); c.rect(18, 20, 40, 21, '#2a0f33'); for (let y = 21; y < 41; y += 3) c.rect(18, y, 40, 1, P.breach[0]);
  for (let i = 0; i < 5; i++) { c.rect(25 + i, 25 + i, 3, 2, P.breach[3]); c.rect(25 + i, 33 - i, 3, 2, P.breach[3]); } c.rect(40, 32, 11, 3, P.breach[3]);
  for (const [x, w, h, r] of [[13, 8, 13, P.breach], [38, 7, 9, P.breach], [64, 8, 14, P.breach], [25, 6, 7, P.purple], [52, 6, 8, P.purple]] as const) crystalShape(c, x, 48, w, h, r);
  return c.outline();
}
function charterplate(): Canvas { const c = new Canvas(46, 40); c.rect(2, 2, 42, 36, P.amber[1]); c.rect(2, 2, 42, 2, P.amber[4]); c.rect(2, 2, 1, 36, P.amber[3]); c.rect(5, 6, 36, 29, P.amber[2]); c.rect(5, 6, 36, 1, P.amber[1]); crystalShape(c, 23, 17, 7, 10, P.crystal); for (let i = 0; i < 5; i++) { const w = [26, 22, 28, 18, 24][i]!; c.rect(23 - w / 2, 20 + i * 3, w, 1, P.amber[0]); } for (const [x, y] of [[4, 4], [41, 4], [4, 35], [41, 35]] as const) c.px(x, y, INK); return c.outline(); }
function logstand(): Canvas { const c = new Canvas(34, 46); c.rect(14, 24, 6, 16, P.stone[1]); c.rect(14, 24, 2, 16, P.stone[3]); c.rect(8, 39, 18, 4, P.stone[0]); c.rect(8, 39, 18, 1, P.stone[2]); c.poly([[3, 15], [30, 15], [28, 25], [5, 25]], P.purple[1]); c.poly([[5, 13], [16, 15], [16, 23], [6, 22]], P.white); c.poly([[17, 15], [28, 13], [27, 22], [17, 23]], P.cream[3]); for (let i = 0; i < 3; i++) { c.rect(8, 16 + i * 2, 6, 1, P.stone[0]); c.rect(19, 16 + i * 2, 6 - i, 1, P.stone[0]); } c.rect(22, 7, 2, 8, P.amber[2]); c.ellipse(23, 6, 3, 3, P.amber[3]); return c.outline(); }
function keydrawers(shut: boolean): Canvas {
  const c = new Canvas(88, 60); c.rect(3, 4, 82, 54, P.stone[1]); c.rect(3, 4, 82, 2, P.stone[4]); c.rect(80, 6, 5, 52, P.stone[0]);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 6 + i * 12, y = 9 + j * 16, six = i === 5 && j === 0; c.rect(x, y, 11, 14, INK); c.rect(x + 1, y + 1, 9, 12, P.stone[2]); c.rect(x + 1, y + 1, 9, 1, P.stone[4]); c.rect(x + 3, y + 8, 5, 2, P.amber[2]); c.rect(x + 3, y + 8, 5, 1, P.amber[4]); c.rect(x + 4, y + 4, 3, 2, six && !shut ? P.breach[2] : P.crystal[3]); if (six && !shut) { c.rect(x + 1, y + 1, 9, 2, P.night[0]); c.rect(x, y + 3, 11, 12, INK); c.rect(x + 1, y + 4, 9, 10, P.stone[3]); c.rect(x + 1, y + 4, 9, 1, P.white); c.rect(x + 3, y + 10, 5, 2, P.amber[2]); c.rect(x + 4, y + 6, 3, 2, P.breach[3]); } }
  c.rect(5, 55, 74, 3, P.stone[0]); return c.outline();
}
function ribbondesk(f: number): Canvas {
  const c = new Canvas(82, 54); c.rect(4, 28, 74, 10, P.stone[2]); c.rect(4, 28, 74, 2, P.stone[4]); c.rect(6, 38, 70, 4, P.stone[0]); c.rect(8, 42, 7, 10, P.stone[1]); c.rect(67, 42, 7, 10, P.stone[1]);
  // One long ribbon from reel to reel, all its colours mixed
  for (const x of [13, 68]) { c.ellipse(x, 14, 9, 9, P.purple[1]); c.ellipse(x - 1, 13, 7, 7, P.purple[3]); c.ellipse(x, 14, 3, 3, INK); for (let i = 0; i < 3; i++) { const a = f * 0.5 + (i * Math.PI * 2) / 3; c.rect(Math.round(x + Math.cos(a) * 5), Math.round(14 + Math.sin(a) * 5), 2, 2, P.purple[0]); } }
  c.rect(13, 21, 56, 6, P.white); c.rect(13, 26, 56, 1, P.cream[1]); [P.amber, P.breach, P.blue, P.crystal, P.breach, P.amber, P.blue].forEach((r, i) => c.rect(16 + i * 8 - f * 2, 23, 6, 2, r[2]));
  // Three trays, one for each kind of thing
  [P.amber, P.blue, P.jade].forEach((r, i) => { const x = 12 + i * 21; c.rect(x, 31, 17, 6, r[1]); c.rect(x + 1, 32, 15, 3, r[3]); c.rect(x + 4, 30, 9, 3, P.white); }); return c.outline();
}
function speakhorn(f: number): Canvas {
  const c = new Canvas(66, 60); c.rect(5, 36, 56, 22, P.wood[2]); c.rect(5, 36, 56, 2, P.wood[4]); c.rect(9, 41, 48, 13, P.wood[1]); for (let i = 0; i < 5; i++) { c.rect(12 + i * 9, 44, 6, 6, INK); c.rect(13 + i * 9, 45, 4, 4, (i + f) % 3 ? P.crystal[2] : P.amber[3]); }
  // A brass horn, big enough to put your head in
  c.poly([[30, 34], [36, 34], [35, 24], [31, 24]], P.amber[1]); c.poly([[31, 26], [35, 26], [52, 6], [22, 2]], P.amber[2]); c.poly([[31, 26], [33, 26], [30, 4], [22, 2]], P.amber[3]); c.ellipse(37, 6, 17, 5, P.amber[1]); c.ellipse(36, 5, 16, 4, P.amber[4]); c.ellipse(37, 6, 13, 3, P.wood[0]);
  if (f) for (const [x, y] of [[14, 6], [10, 12], [57, 9]] as const) { c.rect(x, y, 2, 4, P.crystal[3]); }
  c.rect(8, 28, 9, 8, P.stone[2]); c.rect(8, 28, 9, 1, P.stone[4]); c.ellipse(12, 26, 3, 3, P.breach[2]); return c.outline();
}
function breachgrowth(f: number, grey: boolean): Canvas { const c = new Canvas(50, 48), a = grey ? P.stone : P.breach, b = grey ? P.slate : P.purple; crystalShape(c, 14, 44, 12, 26, b); crystalShape(c, 36, 44, 11, 22, a); crystalShape(c, 25, 45, 15, 41, a); crystalShape(c, 8, 45, 8, 13, a); crystalShape(c, 43, 45, 7, 12, b); if (f && !grey) { c.line(25, 8, 23, 38, P.breach[4]); c.line(36, 26, 35, 40, P.breach[4]); } return c.outline(); }

function mailstation(f: number): Canvas {
  const c = new Canvas(74, 60);
  c.rect(4, 36, 66, 10, P.wood[3]); c.rect(4, 36, 66, 2, P.wood[4]); c.rect(6, 46, 62, 12, P.wood[2]); c.rect(9, 48, 18, 8, P.wood[1]); c.rect(47, 48, 18, 8, P.wood[1]); c.rect(16, 51, 4, 2, P.amber[3]); c.rect(54, 51, 4, 2, P.amber[3]);
  c.rect(17, 4, 40, 30, P.crystal[1]); c.rect(17, 4, 40, 3, P.crystal[2]); c.rect(20, 8, 34, 22, P.night[0]); c.rect(31, 33, 12, 4, P.stone[1]);
  envelope(c, 24, 12, 13, 9); for (let i = 0; i < 4; i++) c.rect(40, 12 + i * 4, i === f ? 11 : 8, 2, i === 1 ? P.breach[2] : P.crystal[3]); c.rect(24, 24, 27, 2, f ? P.breach[2] : P.breach[1]);
  c.rect(24, 38, 26, 5, P.stone[3]); for (let i = 0; i < 8; i++) c.rect(25 + i * 3, 39, 2, 1, P.stone[1]); c.rect(26, 41, 20, 1, P.stone[1]);
  c.rect(60, 30, 7, 7, P.red[2]); c.rect(61, 27, 2, 4, P.white); c.rect(7, 31, 9, 5, P.white); c.rect(8, 29, 9, 5, P.cream[2]); return c.outline();
}
function cabinet(): Canvas { const c = new Canvas(44, 50); c.rect(3, 3, 38, 45, P.green[1]); c.rect(3, 3, 38, 2, P.green[3]); c.rect(36, 5, 5, 43, P.green[0]); for (let j = 0; j < 3; j++) { c.rect(6, 7 + j * 14, 29, 12, P.green[2]); c.rect(6, 7 + j * 14, 29, 1, P.green[4]); c.rect(14, 10 + j * 14, 13, 4, P.white); c.rect(16, 11 + j * 14, 8, 1, INK); c.rect(17, 16 + j * 14, 7, 2, P.amber[3]); } c.rect(12, 5, 18, 5, P.white); c.rect(15, 3, 6, 4, P.amber[2]); return c.outline(); }
function noticeboard(): Canvas { const c = new Canvas(50, 36); c.rect(2, 2, 46, 32, P.wood[2]); c.rect(4, 4, 42, 28, P.brick[4]); const note = (x: number, y: number, w: number, h: number, k: string) => { c.rect(x + 1, y + 1, w, h, INK, 90); c.rect(x, y, w, h, k); for (let i = 2; i < h - 1; i += 2) c.rect(x + 2, y + i, w - 4 - (i % 4), 1, P.stone[1]); c.px(x + w / 2, y, P.red[2]); }; note(7, 6, 15, 22, P.white); note(26, 6, 16, 11, P.amber[4]); note(27, 20, 13, 9, P.blue[4]); return c.outline(); }
function conveyor(f: number): Canvas { const c = new Canvas(100, 34); c.rect(4, 12, 92, 10, P.night[2]); c.rect(4, 12, 92, 1, P.stone[2]); for (let i = -1; i < 12; i++) c.rect(6 + i * 8 + f * 2, 13, 1, 8, P.night[3]); c.rect(4, 22, 92, 6, P.stone[1]); c.rect(4, 22, 92, 1, P.stone[3]); for (const x of [8, 47, 86]) c.rect(x, 28, 5, 5, P.stone[0]); for (let i = 0; i < 4; i++) { const x = 6 + ((i * 24 + f * 2) % 80); envelope(c, x, 5 + (i % 2), 14, 10); } c.ellipse(9, 17, 3, 3, P.amber[2]); c.ellipse(91, 17, 3, 3, P.amber[2]); return c.outline(); }
function doorlog(): Canvas { const c = new Canvas(32, 38); c.rect(12, 18, 8, 16, P.wood[2]); c.rect(8, 33, 16, 3, P.wood[1]); c.poly([[3, 14], [28, 14], [25, 21], [6, 21]], P.wood[3]); c.rect(4, 7, 12, 11, P.white); c.rect(16, 7, 12, 11, P.cream[3]); c.rect(15, 7, 1, 11, P.stone[2]); for (let i = 0; i < 4; i++) { c.rect(6, 9 + i * 2, 8, 1, P.stone[1]); c.rect(18, 9 + i * 2, 8, 1, i === 2 ? P.breach[2] : P.stone[1]); } return c.outline(); }
function letters(s: number): Canvas { const c = new Canvas(38, 28); for (let i = 0; i < 11; i++) { const y = 21 - Math.floor(i / 4) * 5 - (i % 2) * 2, x = 3 + (i % 4) * 7 + hash(i, s) * 5 + Math.floor(i / 4) * 3; envelope(c, Math.round(x) & ~1, y, 12, 8); } return c.outline(); }

function bigwheel(f: number): Canvas {
  const c = new Canvas(74, 80), m = 36.5, y0 = 36; c.rect(16, 66, 42, 12, P.wood[2]); c.rect(16, 66, 42, 2, P.wood[4]); c.rect(26, 60, 22, 8, P.stone[1]);
  c.ellipse(m, y0, 34, 34, INK); c.ellipse(m, y0, 33, 33, P.amber[1]); c.ellipse(m - 1, y0 - 1, 31, 31, P.amber[2]); c.ellipse(m, y0, 28, 28, P.night[1]);
  for (let i = 0; i < 26; i++) { const a = (i * Math.PI * 2) / 26; c.rect(m + Math.cos(a) * 25 - 1, y0 + Math.sin(a) * 25 - 1, 2, 3, i % 2 ? P.white : P.amber[3]); }
  c.ellipse(m, y0, 20, 20, P.purple[1]); c.ellipse(m - 1, y0 - 1, 18, 18, P.purple[2]);
  for (let i = 0; i < 13; i++) { const a = ((i + f / 4) * Math.PI * 2) / 13; c.rect(m + Math.cos(a) * 15 - 1, y0 + Math.sin(a) * 15 - 1, 2, 3, P.crystal[3]); }
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + (f * Math.PI) / 26; c.line(m, y0, m + Math.cos(a) * 11, y0 + Math.sin(a) * 11, P.amber[2]); }
  c.ellipse(m, y0, 5, 5, P.amber[3]); crystalShape(c, m, y0 + 5, 6, 10, P.crystal); c.poly([[33, 0], [40, 0], [36.5, 6]], P.breach[2]); return c.outline();
}
function workbench(): Canvas { const c = new Canvas(72, 44); c.rect(3, 16, 66, 11, P.wood[3]); c.rect(3, 16, 66, 2, P.wood[4]); c.rect(5, 27, 62, 4, P.wood[1]); c.rect(7, 31, 6, 11, P.wood[2]); c.rect(59, 31, 6, 11, P.wood[2]); c.ellipse(17, 16, 8, 5, P.amber[2]); c.ellipse(17, 16, 5, 3, P.purple[2]); c.px(17, 16, P.white); c.rect(30, 15, 16, 9, P.white); for (let i = 0; i < 3; i++) c.rect(32, 17 + i * 2, 11, 1, P.stone[1]); c.ellipse(56, 13, 6, 6, P.amber[1]); c.ellipse(56, 13, 4, 4, P.blue[4]); c.line(60, 17, 64, 22, P.wood[1]); c.rect(47, 7, 3, 9, P.white); c.rect(48, 4, 1, 3, P.amber[3]); return c.outline(); }
function bookcase(): Canvas { const c = new Canvas(50, 64); c.rect(3, 3, 44, 59, P.wood[1]); c.rect(3, 3, 44, 2, P.wood[3]); const k = [P.red, P.blue, P.green, P.purple, P.amber, P.crystal]; for (let j = 0; j < 4; j++) { c.rect(6, 7 + j * 14, 38, 12, P.night[0]); let x = 7; for (let i = 0; x < 41; i++) { const h = 7 + Math.floor(hash(i, j) * 4), w = 3 + Math.floor(hash(i, j, 2) * 2), r = k[Math.floor(hash(i, j, 3) * 6)]!; c.rect(x, 19 + j * 14 - h, w, h, r[2]); c.rect(x, 19 + j * 14 - h, 1, h, r[3]); c.rect(x, 21 + j * 14 - h, w, 1, P.amber[4]); x += w; } } return c.outline(); }
function bust(): Canvas { const c = new Canvas(28, 50); c.rect(6, 32, 16, 16, P.stone[2]); c.rect(4, 30, 20, 3, P.stone[4]); c.rect(4, 46, 20, 3, P.stone[1]); c.rect(9, 38, 10, 5, P.amber[2]); c.rect(11, 40, 1, 2, INK); c.rect(13, 40, 1, 2, INK); c.rect(15, 40, 1, 2, INK); c.ellipse(14, 27, 8, 4, P.stone[3]); c.rect(11, 20, 6, 6, P.stone[3]); c.ellipse(14, 14, 7, 8, P.stone[4]); c.rect(17, 8, 3, 12, P.stone[2]); c.rect(11, 14, 2, 1, P.stone[0]); c.rect(15, 14, 2, 1, P.stone[0]); c.rect(12, 18, 4, 1, P.stone[1]); for (let i = 0; i < 6; i++) c.rect(6 + i * 3, 7 - (i % 2) + Math.abs(i - 2.5), 3, 2, i % 2 ? P.green[2] : P.amber[3]); return c.outline(); }
function starchart(): Canvas { const c = new Canvas(46, 44); c.poly([[3, 4], [43, 2], [43, 40], [3, 41]], P.blue[0]); c.rect(1, 2, 44, 3, P.wood[3]); c.rect(1, 39, 44, 3, P.wood[3]); c.ellipse(23, 22, 14, 14, P.blue[1]); c.ellipse(23, 22, 12, 12, P.blue[0]); const s: [number, number][] = [[14, 14], [20, 18], [27, 15], [33, 21], [28, 28], [18, 29]]; s.forEach(([x, y], i) => { const n = s[(i + 1) % s.length]!; if (i < 5) c.line(x, y, n[0], n[1], P.blue[3]); c.rect(x - 1, y - 1, 2, 2, P.amber[4]); }); return c.outline(); }
function tallclock(): Canvas { const c = new Canvas(30, 70); c.rect(5, 6, 20, 62, P.wood[2]); c.rect(3, 4, 24, 3, P.wood[4]); c.poly([[15, 0], [24, 5], [6, 5]], P.wood[3]); c.rect(3, 64, 24, 4, P.wood[1]); c.ellipse(15, 17, 8, 8, INK); c.ellipse(15, 17, 7, 7, P.white); c.line(15, 17, 15, 12, INK); c.line(15, 17, 13, 21, P.breach[2]); c.rect(9, 30, 12, 30, P.night[1]); c.rect(15, 30, 1, 19, P.amber[2]); c.ellipse(15, 50, 3, 3, P.amber[3]); return c.outline(); }
function telescope(): Canvas { const c = new Canvas(40, 48); c.line(20, 26, 10, 45, P.wood[2]); c.line(21, 26, 11, 45, P.wood[2]); c.line(20, 26, 30, 45, P.wood[1]); c.line(21, 26, 31, 45, P.wood[1]); c.rect(20, 26, 2, 20, P.wood[3]); c.poly([[4, 26], [32, 5], [37, 11], [8, 31]], P.amber[2]); c.poly([[4, 26], [32, 5], [34, 7], [5, 28]], P.amber[4]); c.line(30, 6, 36, 13, P.purple[1]); c.line(14, 19, 18, 25, P.purple[1]); return c.outline(); }
function keychest(open: boolean): Canvas { const c = new Canvas(42, 40); if (open) { c.rect(4, 6, 34, 9, P.night[1]); c.rect(3, 3, 36, 5, P.purple[2]); c.rect(3, 3, 36, 1, P.purple[4]); crystalShape(c, 21, 22, 10, 17, P.amber); } else { c.rect(3, 11, 36, 10, P.purple[2]); c.rect(3, 11, 36, 2, P.purple[4]); } c.rect(3, 21, 36, 16, P.purple[1]); for (const x of [8, 31]) c.rect(x, open ? 21 : 11, 3, open ? 16 : 26, P.amber[2]); c.rect(3, 21, 36, 2, P.amber[2]); c.rect(16, 19, 10, 10, P.amber[3]); c.rect(20, 22, 2, 4, INK); return c.outline(); }
function candles(f: number): Canvas { const c = new Canvas(16, 42); c.rect(7, 16, 2, 22, P.night[3]); c.rect(4, 37, 8, 3, P.night[3]); c.rect(3, 14, 10, 2, P.amber[1]); c.rect(6, 7, 4, 7, P.white); c.rect(7 - f, 3, 2, 4, P.amber[3]); c.px(7, 2 + f, P.amber[4]); return c.outline(); }

function letter(): Canvas { const c = new Canvas(13, 11); envelope(c, 1, 1, 10, 7); return c.outline(); }
/** The recovered key and the message canister it arrives in, for the ending. */
export function key(r: Ramp): Canvas { const c = new Canvas(40, 20); c.ellipse(10, 10, 8, 8, r[2]); c.ellipse(9, 9, 6, 6, r[3]); c.ellipse(10, 10, 4, 4, INK); crystalShape(c, 10, 14, 5, 8, P.crystal); c.rect(17, 8, 20, 4, r[2]); c.rect(17, 8, 20, 1, r[4]); c.rect(28, 12, 3, 4, r[2]); c.rect(33, 12, 4, 5, r[2]); return c.outline(); }
export function wordLock(): Canvas { const c = new Canvas(52, 30); c.rect(14, 2, 24, 3, P.stone[3]); c.rect(12, 4, 4, 10, P.stone[3]); c.rect(36, 4, 4, 10, P.stone[2]); c.rect(3, 12, 46, 16, P.amber[2]); c.rect(3, 12, 46, 2, P.amber[4]); for (let i = 0; i < 5; i++) { c.rect(7 + i * 8, 16, 6, 9, P.night[1]); c.rect(9 + i * 8, 18, 2, 5, P.white); } return c.outline(); }
export function canister(): Canvas { const c = new Canvas(28, 48); c.rect(5, 8, 18, 32, P.blue[3]); c.rect(7, 8, 3, 32, P.blue[4]); c.rect(19, 8, 4, 32, P.blue[2]); c.rect(3, 3, 22, 8, P.amber[2]); c.rect(3, 3, 22, 2, P.amber[4]); c.rect(3, 38, 22, 7, P.amber[2]); c.rect(3, 38, 22, 1, P.amber[4]); envelope(c, 7, 19, 14, 10); return c.outline(); }

export function furniture(): Record<string, Canvas> {
  const o: Record<string, Canvas> = { cabinet: cabinet(), noticeboard: noticeboard(), doorlog: doorlog(), 'letters-0': letters(1), 'letters-1': letters(7), letter: letter(), workbench: workbench(), bookcase: bookcase(), bust: bust(), starchart: starchart(), tallclock: tallclock(), telescope: telescope(), keychest: keychest(false), 'keychest-open': keychest(true), threadreel: threadreel(), patternbook: patternbook(), passrack: passrack(), costumes: costumes(), silklamp: silklamp(), petal: petal(), namefile: namefile(), masterclock: masterclock(), portcard: portcard(), leaseboard: leaseboard(), teaurn: teaurn('calm'), 'teaurn-caught': teaurn('caught'), 'teaurn-cut': teaurn('cut'), ticketprinter: ticketprinter(), cablecoil: cablecoil(), crates: crates(), boxshelf: boxshelf(), notestand: notestand(), storyboard: storyboard(false), 'storyboard-told': storyboard(true), pagecase: pagecase(), bookcart: bookcart(), paperstack: paperstack(), amberleaf: amberleaf(), charterplate: charterplate(), logstand: logstand(), keydrawers: keydrawers(false), 'keydrawers-shut': keydrawers(true), 'breachgrowth-grey': breachgrowth(0, true) };
  for (const f of [0, 1]) { o[`mailstation-${f}`] = mailstation(f); o[`candles-${f}`] = candles(f); o[`bookdesk-${f}`] = bookdesk(f); o[`mendloom-${f}`] = mendloom(f); o[`cushions-${f}`] = cushions(f); o[`scopedesk-${f}`] = scopedesk(f); o[`dishrack-${f}`] = dishrack(f); o[`callbox-${f}`] = callbox(f); o[`mastbox-${f}`] = mastbox(f); o[`clockbench-${f}`] = clockbench(f); o[`memcase-${f}`] = memcase(f); o[`urntrolley-${f}`] = urntrolley(f); o[`lodesick-${f}`] = lodeEye(f, false); o[`lodewell-${f}`] = lodeEye(f, true); o[`ribbondesk-${f}`] = ribbondesk(f); o[`speakhorn-${f}`] = speakhorn(f); o[`breachgrowth-${f}`] = breachgrowth(f, false); }
  for (const f of [0, 1, 2, 3]) { o[`conveyor-${f}`] = conveyor(f); o[`bigwheel-${f}`] = bigwheel(f); o[`greatweb-${f}`] = greatweb(f); }
  return o;
}
