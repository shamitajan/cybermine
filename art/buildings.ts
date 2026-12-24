import { Canvas, hash, noise } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';

type Finish = 'plank' | 'brick' | 'stone' | 'panel' | 'plaster';

function wall(c: Canvas, x: number, y: number, w: number, h: number, r: Ramp, f: Finish): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let v = 3;
    if (f === 'plank') v = i % 8 === 0 ? 1 : i % 8 === 1 ? 4 : hash(Math.floor(i / 8), Math.floor(j / 6), 4) > 0.85 ? 2 : 3;
    if (f === 'brick') {
      const row = Math.floor(j / 4), o = (i + (row % 2) * 4) % 8;
      v = j % 4 === 3 || o === 7 ? 1 : hash(Math.floor((i + (row % 2) * 4) / 8), row, 9) > 0.75 ? 3 : 2;
      if (v > 1 && j % 4 === 0) v++;
    }
    if (f === 'stone') {
      const row = Math.floor(j / 7), o = (i + (row % 2) * 7) % 14;
      v = j % 7 === 6 || o === 13 ? 1 : j % 7 === 0 || o === 0 ? 4 : hash(Math.floor((i + (row % 2) * 7) / 14), row, 2) > 0.7 ? 2 : 3;
    }
    if (f === 'panel') v = i % 16 === 0 || j % 14 === 13 ? 1 : i % 16 === 1 ? 4 : (i % 16 === 3 || i % 16 === 14) && (j % 14 === 1 || j % 14 === 11) ? 1 : 3;
    if (i >= w - 4) v = Math.max(0, v - 1);
    if (j < 4) v = Math.max(0, v - 1);
    c.px(x + i, y + j, r[v as 0]);
  }
  c.rect(x, y + h - 4, w, 4, P.stone[1]); c.rect(x, y + h - 4, w, 1, P.stone[3]);
  for (let i = 5; i < w; i += 9) c.rect(x + i, y + h - 3, 1, 3, P.stone[0]);
}

/** Shingled hip roof. The top edge is inset on both sides. */
function roof(c: Canvas, x: number, y: number, w: number, h: number, inset: number, r: Ramp): void {
  for (let j = 0; j < h; j++) {
    const k = Math.round(inset * (1 - j / (h - 1))), row = Math.floor(j / 5);
    for (let i = k; i < w - k; i++) {
      const t = (i + (row % 2) * 4) % 8, m = j % 5;
      let v = m === 4 ? 1 : t === 7 ? 1 : m === 0 ? 3 : 2;
      if (m === 3 && (t === 0 || t === 6)) v = 1;
      if (m < 3 && hash(Math.floor((i + (row % 2) * 4) / 8), row, 5) > 0.82) v++;
      if (i < k + 3) v = Math.min(4, v + 1);
      if (i > w - k - 6) v = Math.max(0, v - 1);
      c.px(x + i, y + j, r[v as 0]);
    }
  }
  c.rect(x + inset - 1, y - 2, w - inset * 2 + 2, 3, r[3]); c.rect(x + inset - 1, y - 2, w - inset * 2 + 2, 1, r[4]);
  c.rect(x - 1, y + h, w + 2, 3, r[1]); c.rect(x - 1, y + h, w + 2, 1, r[3]); c.rect(x, y + h + 3, w, 2, INK, 90);
}

function windowAt(c: Canvas, x: number, y: number, w: number, h: number, lit: Ramp, frame: Ramp): void {
  c.rect(x - 2, y - 2, w + 4, h + 4, INK); c.rect(x - 1, y - 1, w + 2, h + 2, frame[3]);
  c.rect(x, y, w, h, lit[2]); c.rect(x, y, w, Math.ceil(h / 3), lit[1]);
  c.line(x + 1, y + h - 2, x + Math.min(w, h) - 2, y + 1, lit[4]);
  c.rect(x + Math.floor(w / 2), y, 1, h, frame[1]); c.rect(x, y + Math.floor(h / 2), w, 1, frame[1]);
  c.rect(x - 3, y + h + 2, w + 6, 2, frame[4]); c.rect(x - 3, y + h + 4, w + 6, 1, INK);
}

function door(c: Canvas, cx: number, base: number, w: number, h: number, r: Ramp, arched = true): void {
  const x = cx - w / 2, y = base - h;
  if (arched) { c.ellipse(cx - 0.5, y + 2, w / 2 + 3, 8, INK); c.ellipse(cx - 0.5, y + 2, w / 2 + 2, 7, P.stone[3]); }
  c.rect(x - 3, y, w + 6, h, INK); c.rect(x - 2, y, w + 4, h, P.stone[3]); c.rect(x + w, y, 2, h, P.stone[1]);
  if (arched) c.ellipse(cx - 0.5, y + 2, w / 2 - 0.5, 5, r[2]);
  c.rect(x, y, w, h, r[2]);
  for (let i = 0; i < w; i += 4) c.rect(x + i, y, 1, h, r[1]);
  c.rect(x, y + 6, w, 2, r[0]); c.rect(x, y + h - 7, w, 2, r[0]);
  c.rect(x + w - 5, y + Math.floor(h / 2), 2, 3, P.amber[3]);
}

/** Security keypad with a status lamp, on every challenge door. */
function keypad(c: Canvas, x: number, y: number, open: boolean): void {
  c.rect(x, y, 8, 11, INK); c.rect(x + 1, y + 1, 6, 9, P.stone[1]);
  c.rect(x + 2, y + 2, 4, 2, open ? P.crystal[3] : P.breach[2]);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) c.rect(x + 2 + i * 3, y + 5 + j * 2, 1, 1, P.white);
}

function awning(c: Canvas, x: number, y: number, w: number, a: string, b: string): void {
  for (let i = 0; i < w; i++) {
    const s = Math.floor(i / 6) % 2, col = s ? a : b;
    c.rect(x + i, y, 1, 7, col); if (i % 6 > 0 && i % 6 < 5) c.rect(x + i, y + 7, 1, 2, col);
  }
  c.rect(x, y, w, 1, P.white); c.rect(x, y + 9, w, 1, INK, 70);
}

export function crystalShape(c: Canvas, cx: number, base: number, w: number, h: number, r: Ramp): void {
  const l = cx - w / 2, rt = cx + w / 2, sh = base - h * 0.68;
  c.poly([[cx, base - h], [rt, sh], [rt - w * 0.18, base], [l + w * 0.18, base], [l, sh]], r[2]);
  c.poly([[cx, base - h], [l, sh], [l + w * 0.18, base], [cx - w * 0.1, base], [cx - w * 0.14, sh + 2]], r[3]);
  c.poly([[cx + w * 0.2, sh + 2], [rt, sh], [rt - w * 0.18, base], [cx + w * 0.14, base]], r[1]);
  c.line(cx, base - h, cx - w * 0.14, sh + 2, r[4]); c.line(l, sh, cx - w * 0.14, sh + 2, r[4]);
  c.line(cx - w * 0.14, sh + 2, cx + w * 0.2, sh + 2, r[4]);
}

export function envelope(c: Canvas, x: number, y: number, w: number, h: number): void {
  c.rect(x, y, w, h, INK); c.rect(x + 1, y + 1, w - 2, h - 2, P.white);
  c.rect(x + 1, y + h - 3, w - 2, 2, P.cream[2]);
  c.line(x + 1, y + 1, x + w / 2 - 1, y + h * 0.58, P.cream[0]); c.line(x + w - 2, y + 1, x + w / 2, y + h * 0.58, P.cream[0]);
  c.rect(x + w / 2 - 3, y + h * 0.42, 6, 5, P.red[2]); c.px(x + w / 2 - 2, y + h * 0.42 + 1, P.red[4]);
}

function hq(): Canvas {
  const c = new Canvas(196, 156), B = 154, cx = 98;
  // Wings
  for (const x of [8, 130]) {
    wall(c, x, B - 48, 58, 48, P.cream, 'stone'); roof(c, x - 5, B - 82, 68, 32, 13, P.crystal);
    windowAt(c, x + 8, B - 35, 13, 16, P.amber, P.wood); windowAt(c, x + 37, B - 35, 13, 16, P.amber, P.wood);
    c.rect(x + 2, B - 9, 54, 5, P.green[1]);
    for (let i = 0; i < 9; i++) c.ball(x + 5 + i * 6, B - 9, 4, 4, P.grass, i);
  }
  // Central hall
  wall(c, 58, B - 74, 80, 74, P.cream, 'stone'); roof(c, 51, B - 108, 94, 32, 20, P.crystal);
  // Lantern dome that carries the mine crystal
  c.rect(82, B - 124, 32, 16, INK); c.rect(83, B - 123, 30, 15, P.stone[3]); c.rect(107, B - 123, 6, 15, P.stone[1]);
  for (let i = 0; i < 3; i++) c.rect(87 + i * 8, B - 120, 5, 11, P.amber[3]);
  c.rect(79, B - 127, 38, 4, P.amber[2]); c.rect(79, B - 127, 38, 1, P.amber[4]);
  crystalShape(c, 91, B - 127, 9, 16, P.crystal); crystalShape(c, 106, B - 127, 9, 14, P.crystal); crystalShape(c, 98, B - 126, 13, 27, P.crystal);
  // Banner with the crystal mark
  for (const x of [66, 118]) {
    c.rect(x - 1, B - 68, 14, 40, INK); c.rect(x, B - 67, 12, 36, P.crystal[1]); c.rect(x, B - 67, 3, 36, P.crystal[2]);
    c.poly([[x, B - 31], [x + 11, B - 31], [x + 5.5, B - 26]], P.crystal[1]); crystalShape(c, x + 5.5, B - 42, 7, 13, P.amber);
  }
  // Clock-like security emblem above the door
  c.ellipse(97.5, B - 56, 11, 11, INK); c.ellipse(97.5, B - 56, 10, 10, P.amber[2]); c.ellipse(97.5, B - 56, 8, 8, P.night[1]); crystalShape(c, 97.5, B - 50, 8, 13, P.crystal);
  // Columns and doors
  door(c, cx, B, 26, 32, P.blue); c.rect(97, B - 30, 2, 30, INK); c.rect(92, B - 16, 2, 3, P.amber[3]);
  for (const x of [77, 112]) { c.rect(x, B - 40, 7, 40, INK); c.rect(x + 1, B - 39, 5, 39, P.stone[4]); c.rect(x + 4, B - 39, 2, 39, P.stone[2]); c.rect(x - 1, B - 42, 9, 3, P.stone[4]); c.rect(x - 1, B - 4, 9, 4, P.stone[3]); }
  return c.outline();
}

function inbox(): Canvas {
  const c = new Canvas(140, 116), B = 114;
  // Pneumatic mail tubes
  for (const [x, t] of [[120, 52], [127, 40]] as const) { c.rect(x, B - t, 6, t, INK); c.rect(x + 1, B - t, 4, t, P.blue[2]); c.rect(x + 1, B - t, 1, t, P.blue[4]); for (let y = B - t + 6; y < B; y += 14) c.rect(x, y, 6, 3, P.amber[2]); }
  c.rect(108, B - 58, 24, 6, INK); c.rect(108, B - 57, 24, 4, P.blue[2]); c.rect(108, B - 57, 24, 1, P.blue[4]);
  wall(c, 14, B - 48, 104, 48, P.cream, 'plank'); roof(c, 6, B - 88, 120, 38, 18, P.red);
  // Chimney
  c.rect(90, B - 102, 12, 20, INK); c.rect(91, B - 101, 10, 19, P.brick[2]); c.rect(98, B - 101, 3, 19, P.brick[1]); c.rect(89, B - 104, 14, 3, P.stone[3]);
  // Dormer with the giant envelope
  c.poly([[66, B - 106], [95, B - 80], [37, B - 80]], P.red[1]); c.poly([[66, B - 101], [89, B - 80], [43, B - 80]], P.cream[3]);
  c.line(66, B - 106, 36, B - 80, P.red[3]); c.rect(43, B - 80, 47, 18, P.cream[3]); c.rect(43, B - 62, 47, 1, INK, 90); envelope(c, 47, B - 86, 38, 24);
  windowAt(c, 24, B - 34, 16, 14, P.blue, P.wood); windowAt(c, 92, B - 34, 16, 14, P.blue, P.wood);
  awning(c, 19, B - 42, 27, P.red[2], P.white); awning(c, 86, B - 42, 27, P.red[2], P.white);
  door(c, 66, B, 20, 28, P.blue); keypad(c, 80, B - 22, true);
  c.rect(20, B - 10, 24, 7, P.wood[1]); c.rect(20, B - 10, 24, 1, P.wood[3]);
  for (let i = 0; i < 5; i++) { c.ball(23 + i * 5, B - 12, 3, 3, P.grass, i); c.px(23 + i * 5, B - 14, i % 2 ? P.pink[3] : P.amber[3]); }
  return c.outline();
}

function cipher(): Canvas {
  const c = new Canvas(108, 156), B = 154, cx = 54;
  // Annex
  wall(c, 70, B - 34, 32, 34, P.slate, 'stone'); roof(c, 66, B - 54, 40, 18, 8, P.purple); windowAt(c, 82, B - 25, 10, 11, P.amber, P.wood);
  // Round tower
  for (let y = 0; y < 92; y++) for (let x = -30; x <= 30; x++) {
    const a = Math.asin(x / 30.5), u = Math.floor((a + 2) * 9 + (Math.floor(y / 7) % 2) * 0.5 * 2), row = Math.floor(y / 7);
    const edge = Math.abs(((a + 2) * 9 + (row % 2)) % 2) < 0.13 || y % 7 === 6;
    const shade = x < -20 ? 3 : x < 8 ? 4 : x < 20 ? 3 : 2;
    c.px(cx + x, B - 92 + y, P.slate[Math.max(0, shade - (edge ? 2 : hash(u >> 1, row, 3) > 0.72 ? 1 : 0)) as 0]);
  }
  c.rect(23, B - 5, 62, 5, P.stone[1]); c.rect(23, B - 5, 62, 1, P.stone[3]);
  // Cipher wheel band
  c.rect(20, B - 76, 68, 16, INK); c.rect(21, B - 75, 66, 14, P.night[2]); c.rect(21, B - 75, 66, 1, P.night[4]);
  const runes = ['x.x.x.xxx', 'xxx.x.x.x', 'x..xx.x.x', '.x.xxx.x.', 'xx..x..xx', 'x.xxxxx.x', 'xxxx..xxx'];
  runes.forEach((r, i) => [...r].forEach((b, k) => { if (b === 'x') c.rect(26 + i * 9 + (k % 3), B - 72 + Math.floor(k / 3) * 3, 1, 2, i % 3 === 1 ? P.crystal[3] : P.amber[3]); }));
  // Conical roof
  for (let y = 0; y < 54; y++) {
    const w = 3 + (y / 53) ** 1.15 * 34;
    for (let x = -w; x <= w; x++) {
      const row = Math.floor(y / 6), t = Math.floor(((x / w) * 6 + 12 + (row % 2) * 0.5) * 10) % 10;
      let v = y % 6 === 5 || t === 0 ? 1 : x < -w * 0.3 ? 3 : x < w * 0.45 ? 2 : 1; if (y % 6 === 0 && v > 1) v++;
      c.px(cx + x, B - 146 + y, P.purple[v as 0]);
    }
  }
  c.rect(17, B - 92, 75, 3, P.purple[1]); c.rect(17, B - 92, 75, 1, P.purple[4]);
  c.ellipse(54, B - 148, 4, 4, P.amber[2]); c.ellipse(53, B - 149, 2, 2, P.amber[4]);
  // Round window
  c.ellipse(54, B - 48, 9, 9, INK); c.ellipse(54, B - 48, 8, 8, P.amber[2]); c.ellipse(54, B - 48, 6, 6, P.night[1]);
  for (const [x, y] of [[51, 50], [56, 46], [54, 52], [52, 45], [57, 50]] as const) c.px(x, B - y, P.amber[4]);
  door(c, cx, B, 20, 27, P.purple); keypad(c, 68, B - 22, false);
  // Ivy
  for (let i = 0; i < 90; i++) { const y = hash(i, 1) * 56, x = 25 + hash(i, 2) * (4 + y * 0.12) + 1; c.rect(x, B - 6 - y, 2, 2, P.deepwood[(1 + Math.floor(hash(i, 3) * 4)) as 1]); }
  return c.outline();
}

function web(): Canvas {
  const c = new Canvas(144, 124), B = 122, cx = 72;
  // Canvas drum
  for (let y = 0; y < 46; y++) for (let x = -58; x <= 58; x++) {
    const a = Math.asin(x / 59) * 7, fold = Math.abs(a % 1), s = Math.floor(a + 20) % 2;
    const r = s ? P.pink : P.cream; let v = fold > 0.8 ? 1 : fold > 0.55 ? 2 : 3; if (x > 40) v--; if (y < 5) v--;
    c.px(cx + x, B - 46 + y, r[Math.max(0, v) as 0]);
  }
  // Swooping big top
  for (let y = 0; y < 58; y++) {
    const t = y / 57, w = 4 + 64 * t ** 1.7 + t * 0.5;
    for (let x = -w; x <= w; x++) {
      const u = (x / w) * 5, s = Math.floor(u + 20.5) % 2, r = s ? P.jade : P.pink;
      const f = Math.abs((u + 20.5) % 1); let v = f > 0.88 ? 1 : f < 0.14 ? 4 : 3; if (x > w * 0.5) v--; if (x > w * 0.8) v--;
      c.px(cx + x, B - 104 + y, r[Math.max(0, v) as 0]);
    }
  }
  // Scalloped trim
  for (let i = -68; i <= 68; i++) { const d = Math.abs((i + 68) % 12 - 5.5); c.rect(cx + i, B - 47, 1, 9 - d * 0.7, P.amber[d > 4 ? 1 : 2]); c.px(cx + i, B - 47, P.amber[4]); }
  // Silver web strung across the front of the top
  const wx = cx, wy = B - 62, ends: [number, number][] = [[-38, -4], [-28, -20], [-9, -30], [9, -30], [28, -20], [38, -4], [30, 12], [0, 14], [-30, 12]];
  for (const [x, y] of ends) c.line(wx, wy, wx + x, wy + y, P.white, 210);
  for (const k of [0.3, 0.55, 0.8]) ends.forEach(([x, y], i) => { const n = ends[(i + 1) % ends.length]!; const mx = ((x + n[0]) / 2) * k * 0.86, my = ((y + n[1]) / 2) * k * 0.86; c.line(wx + x * k, wy + y * k, wx + mx, wy + my, P.white, 210); c.line(wx + mx, wy + my, wx + n[0] * k, wy + n[1] * k, P.white, 210); });
  // Mechanical spider at the centre
  c.ellipse(wx, wy, 5, 5, INK); c.ellipse(wx, wy, 4, 4, P.breach[1]); c.rect(wx - 2, wy - 1, 2, 2, P.breach[4]); c.rect(wx + 1, wy - 1, 2, 2, P.breach[4]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) c.line(wx + s * 5, wy - 2 + i * 2, wx + s * 10, wy - 6 + i * 6, INK);
  // Pennant pole
  c.rect(cx - 1, B - 120, 2, 18, P.wood[1]); c.ellipse(cx, B - 119, 2, 2, P.amber[3]);
  // Curtain entrance
  c.ellipse(71.5, B - 28, 16, 10, INK); c.rect(56, B - 28, 32, 28, INK); c.ellipse(71.5, B - 28, 14, 8, P.night[0]); c.rect(58, B - 28, 28, 28, P.night[0]);
  for (let y = 0; y < 34; y++) { const w = Math.round(11 - y * 0.16 + (y > 18 ? (y - 18) * 0.12 : 0)); for (let i = 0; i < w; i++) { const v = i % 4 === 3 ? 1 : i % 4 === 0 ? 3 : 2; c.px(58 + i, B - 34 + y, P.purple[v as 0]); c.px(85 - i, B - 34 + y, P.purple[v as 0]); } }
  c.rect(58, B - 14, 10, 2, P.amber[3]); c.rect(76, B - 14, 10, 2, P.amber[3]); keypad(c, 91, B - 24, false);
  return c.outline();
}

function network(): Canvas {
  const c = new Canvas(140, 148), B = 146;
  // Lattice mast
  c.line(112, B - 48, 118, B - 138, P.stone[3]); c.line(128, B - 48, 122, B - 138, P.stone[1]);
  c.line(113, B - 48, 119, B - 138, P.stone[3]); c.line(127, B - 48, 121, B - 138, P.stone[1]);
  for (let i = 0; i < 8; i++) { const y0 = B - 48 - i * 11, w = 8 - i * 0.75; c.line(120 - w, y0, 120 + w, y0 - 11, i % 2 ? P.red[2] : P.stone[4]); c.line(120 + w, y0, 120 - w, y0 - 11, i % 2 ? P.red[1] : P.stone[2]); }
  c.rect(118, B - 144, 4, 7, P.stone[4]);
  for (const y of [120, 100]) { c.rect(110, B - y, 5, 10, P.white); c.rect(126, B - y, 5, 10, P.stone[3]); }
  wall(c, 12, B - 54, 116, 54, P.blue, 'panel');
  // Flat roof deck with a parapet
  c.rect(7, B - 70, 126, 17, P.stone[2]); c.rect(7, B - 70, 126, 2, P.stone[4]); c.rect(7, B - 60, 126, 7, P.blue[1]); c.rect(7, B - 60, 126, 1, P.blue[4]); c.rect(12, B - 53, 116, 2, INK, 110);
  for (let i = 0; i < 11; i++) c.poly([[12 + i * 11, B - 54], [17 + i * 11, B - 54], [21 + i * 11, B - 59], [16 + i * 11, B - 59]], P.amber[3]);
  // Dish
  c.rect(40, B - 82, 8, 14, P.stone[1]); c.rect(40, B - 82, 3, 14, P.stone[3]);
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) {
    const u = (x * 0.8 - y * 0.6) / 25, v = (x * 0.6 + y * 0.8) / 17, d = u * u + v * v;
    if (d <= 1) c.px(44 + x, B - 98 + y, d > 0.86 ? P.stone[4] : v + u * 0.3 > 0.35 ? P.blue[4] : v > -0.2 ? P.stone[3] : P.stone[2]);
  }
  c.line(44, B - 98, 58, B - 114, INK); c.line(45, B - 98, 59, B - 114, P.stone[1]); c.ellipse(59, B - 115, 3, 3, P.red[2]); c.px(58, B - 116, P.red[4]);
  // Vents and server windows
  c.rect(84, B - 80, 18, 12, P.stone[1]); for (let i = 0; i < 4; i++) c.rect(86, B - 78 + i * 3, 14, 1, P.stone[4]);
  for (const x of [20, 94]) { c.rect(x - 1, B - 42, 28, 26, INK); c.rect(x, B - 41, 26, 24, P.night[1]); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const h = hash(i + x, j, 8); c.rect(x + 2 + i * 4, B - 39 + j * 4, 3, 2, h > 0.7 ? P.amber[3] : h > 0.35 ? P.crystal[3] : P.night[3]); } }
  door(c, 70, B, 22, 30, P.stone, false); c.rect(62, B - 26, 16, 6, P.night[1]); c.rect(64, B - 24, 12, 2, P.crystal[2]); keypad(c, 83, B - 24, false);
  // Cable
  for (let i = 0; i < 30; i++) c.rect(128 + Math.sin(i / 4) * 3, B - 30 + i, 2, 1, P.amber[1]);
  return c.outline();
}

function evidence(): Canvas {
  const c = new Canvas(144, 136), B = 134;
  wall(c, 12, B - 56, 120, 56, P.brick, 'brick'); roof(c, 4, B - 92, 136, 34, 22, P.green);
  // Central gable with a clock stopped at the time of the breach
  c.poly([[72, B - 126], [102, B - 96], [42, B - 96]], P.green[1]); c.line(72, B - 126, 42, B - 96, P.green[4]); c.line(72, B - 126, 102, B - 96, P.green[3]);
  wall(c, 48, B - 97, 48, 45, P.brick, 'brick'); c.rect(48, B - 56, 48, 4, P.brick[2]);
  c.poly([[72, B - 119], [93, B - 97], [51, B - 97]], P.brick[3]);
  c.ellipse(71.5, B - 86, 14, 14, INK); c.ellipse(71.5, B - 86, 13, 13, P.amber[2]); c.ellipse(71.5, B - 86, 10, 10, P.white);
  for (let i = 0; i < 12; i++) c.px(71.5 + Math.sin((i * Math.PI) / 6) * 8, B - 86 - Math.cos((i * Math.PI) / 6) * 8, INK);
  c.line(71, B - 86, 71, B - 92, INK); c.line(71, B - 86, 76, B - 82, P.breach[2]);
  // Stone quoins
  for (const x of [12, 126]) for (let i = 0; i < 6; i++) c.rect(x, B - 52 + i * 8, i % 2 ? 6 : 4, 7, P.stone[3]);
  for (const x of [22, 106]) { windowAt(c, x, B - 42, 16, 22, P.amber, P.stone); for (let i = 3; i < 16; i += 5) c.rect(x + i, B - 42, 1, 22, INK); }
  // Magnifier sign on a bracket
  c.ellipse(52, B - 34, 7, 7, INK); c.ellipse(52, B - 34, 6, 6, P.amber[2]); c.ellipse(52, B - 34, 4, 4, P.blue[4]); c.px(50, B - 36, P.white); c.line(48, B - 29, 45, B - 24, P.wood[1]); c.line(49, B - 29, 46, B - 24, P.wood[3]);
  door(c, 72, B, 22, 30, P.green); keypad(c, 88, B - 24, false);
  return c.outline();
}

function vault(k: Ramp = P.breach): Canvas {
  const c = new Canvas(152, 128), B = 126, cx = 76;
  // Rock surround
  for (let y = 8; y < 128; y++) for (let x = 0; x < 152; x++) {
    const n = noise(x / 11, y / 9, 7), arch = Math.hypot((x - cx) / 68, (y - 88) / 78) + (n - 0.5) * 0.2;
    if (arch > 1 || y > B) continue;
    const st = noise(x / 5, y / 14, 12); let v = st > 0.62 ? 2 : st > 0.36 ? 1 : 0; if (arch > 0.86 && y < 60) v += 2; if (x < 40 && v < 2) v++;
    c.px(x, y, P.slate[Math.min(4, v) as 0]);
  }
  crystalShape(c, 18, B, 14, 32, k); crystalShape(c, 29, B, 10, 20, P.purple); crystalShape(c, 134, B, 14, 36, k); crystalShape(c, 122, B, 10, 18, P.purple);
  crystalShape(c, 38, 34, 9, 20, P.purple); crystalShape(c, 112, 32, 11, 24, k);
  // Frame
  const vy = B - 42;
  c.ellipse(cx, vy, 45, 45, INK); c.ellipse(cx, vy, 43, 43, P.stone[1]); c.ellipse(cx - 1, vy - 1, 41, 41, P.stone[2]);
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; c.ellipse(cx + Math.cos(a) * 38, vy + Math.sin(a) * 38, 2, 2, P.stone[0]); c.px(cx + Math.cos(a) * 38 - 1, vy + Math.sin(a) * 38 - 1, P.stone[4]); }
  c.ellipse(cx, vy, 33, 33, INK); c.ellipse(cx, vy, 31, 31, P.night[2]); c.ellipse(cx - 2, vy - 2, 28, 28, P.night[3]); c.ellipse(cx, vy, 25, 25, P.night[1]);
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; c.line(cx + Math.cos(a) * 27, vy + Math.sin(a) * 27, cx + Math.cos(a) * 30, vy + Math.sin(a) * 30, P.night[4]); }
  // The corrupted eye of LODE
  c.ellipse(cx, vy, 19, 12, k[0]); c.ellipse(cx, vy, 17, 10, k[1]); c.ellipse(cx, vy, 10, 10, k[2]); c.ellipse(cx, vy, 7, 7, k[3]); c.rect(cx - 1, vy - 8, 3, 17, INK); c.rect(cx - 5, vy - 5, 2, 3, P.white);
  // Threshold
  c.rect(cx - 30, B - 7, 61, 7, INK); c.rect(cx - 29, B - 6, 59, 6, P.stone[2]); c.rect(cx - 29, B - 6, 59, 1, P.stone[4]);
  for (let i = 0; i < 8; i++) c.poly([[cx - 27 + i * 7, B - 1], [cx - 24 + i * 7, B - 1], [cx - 21 + i * 7, B - 4], [cx - 24 + i * 7, B - 4]], P.amber[2]);
  keypad(c, 122, B - 44, false);
  c.rect(cx - 46, B - 30, 3, 30, P.amber[1]); c.rect(cx - 46, B - 30, 1, 30, P.amber[3]);
  return c.outline();
}

export const buildings: Record<string, () => Canvas> = { hq, inbox, cipher, web, network, evidence, vault: () => vault(), 'vault-well': () => vault(P.crystal) };
