import { Canvas, hash, noise } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';
import { crystalShape, envelope } from './buildings.ts';

function trunk(c: Canvas, cx: number, base: number, h: number, w = 5): void {
  c.rect(cx - w / 2, base - h, w, h, P.wood[2]); c.rect(cx - w / 2, base - h, 1, h, P.wood[3]); c.rect(cx + w / 2 - 2, base - h, 2, h, P.wood[1]);
  c.rect(cx - w / 2 - 1, base - 2, w + 2, 2, P.wood[1]);
}
function leafy(r: Ramp, seed: number, fruit?: string): Canvas {
  const c = new Canvas(40, 48);
  trunk(c, 20, 46, 14, 6);
  c.ball(12, 25, 10, 9, r, seed); c.ball(28, 25, 10, 9, r, seed + 1); c.ball(20, 16, 14, 13, r, seed + 2); c.ball(20, 28, 10, 7, r, seed + 3);
  if (fruit) for (let i = 0; i < 7; i++) { const x = 9 + hash(i, seed) * 22, y = 10 + hash(i, seed, 2) * 20; c.rect(x, y, 2, 2, fruit); }
  return c.outline();
}
function pine(r: Ramp): Canvas {
  const c = new Canvas(34, 54); trunk(c, 17, 52, 10, 5);
  for (let k = 0; k < 4; k++) {
    const top = 2 + k * 10, w = 6 + k * 3;
    for (let y = 0; y < 16; y++) { const hw = 1 + (y / 15) * w; for (let x = -hw; x <= hw; x++) { let v = x < -hw * 0.3 ? 3 : x < hw * 0.35 ? 2 : 1; if (y > 12) v = Math.max(0, v - 1); if (hash(x, y, k) > 0.9) v++; if (y === 15 && Math.round(x + 30) % 3 === 0) continue; c.px(17 + x, top + y, r[v as 0]); } }
  }
  return c.outline();
}
function willow(): Canvas {
  const c = new Canvas(46, 50); trunk(c, 23, 48, 20, 6);
  c.ball(23, 16, 18, 13, P.pink, 5); c.ball(13, 20, 10, 8, P.pink, 6); c.ball(33, 20, 10, 8, P.pink, 7);
  for (let i = 0; i < 12; i++) { const x = 5 + i * 3.3, l = 8 + hash(i, 4) * 10; if (Math.abs(x - 23) < 4) continue; for (let y = 0; y < l; y++) c.rect(x, 22 + y, 2, 1, P.pink[(hash(i, 9) > 0.5 ? 2 : 3) - (y > l - 3 ? 1 : 0) as 1]); }
  return c.outline();
}
function bush(r: Ramp, dots?: string): Canvas {
  const c = new Canvas(24, 18); c.ball(8, 10, 7, 6, r, 1); c.ball(16, 10, 6, 6, r, 2); c.ball(12, 8, 7, 6, r, 3);
  if (dots) for (let i = 0; i < 5; i++) c.rect(5 + hash(i, 1) * 13, 5 + hash(i, 2) * 8, 2, 2, dots);
  return c.outline();
}
function rock(r: Ramp, seed: number): Canvas { const c = new Canvas(24, 18); c.ball(11, 10, 9, 6, r, seed, 0.35); c.rect(4, 15, 15, 1, r[0]); return c.outline(); }
function flower(a: Ramp, s: number): Canvas {
  const c = new Canvas(10, 12); c.rect(4 + s, 6, 1, 5, P.grass[0]); c.px(3 + s, 9, P.grass[0]);
  c.rect(3 + s, 2, 3, 5, a[2]); c.rect(2 + s, 3, 5, 3, a[3]); c.rect(4 + s, 4, 1, 1, P.amber[4]); return c;
}
function tuft(r: Ramp, s: number): Canvas { const c = new Canvas(12, 10); for (const [x, h] of [[2, 4], [4, 7], [6, 8], [8, 5]] as const) { c.line(x, 9, x + s + (x > 5 ? 1 : -1), 9 - h, r[x % 4 ? 1 : 0]); } return c; }
function reed(s: number): Canvas { const c = new Canvas(12, 22); for (const [x, h] of [[3, 14], [6, 18], [9, 12]] as const) { c.line(x, 21, x + s, 21 - h, P.jade[1]); c.rect(x + s - 0.5, 21 - h, 2, 5, P.wood[2]); } return c; }

function crystal(f: number): Canvas {
  const c = new Canvas(68, 84), lift = [0, 1, 2, 1][f]!;
  c.ellipse(34, 68, 31, 13, INK); c.ellipse(34, 67, 30, 12, P.stone[2]); c.ellipse(34, 65, 30, 12, P.stone[4]); c.ellipse(34, 65, 26, 9, P.water[2]);
  c.ellipse(34, 66, 22, 7, P.water[3]); for (let i = 0; i < 6; i++) c.rect(14 + ((i * 11 + f * 3) % 40), 61 + (i % 4) * 3, 4, 1, P.water[4]);
  c.rect(26, 56, 16, 11, INK); c.rect(27, 56, 14, 10, P.stone[3]); c.rect(36, 56, 5, 10, P.stone[1]); c.rect(24, 54, 20, 3, P.amber[2]); c.rect(24, 54, 20, 1, P.amber[4]);
  crystalShape(c, 34, 50 - lift, 21, 45, P.crystal); return c.outline();
}
function terminal(f: number): Canvas {
  const c = new Canvas(26, 34); c.rect(10, 22, 6, 9, P.stone[1]); c.rect(6, 30, 14, 3, P.stone[2]); c.rect(6, 30, 14, 1, P.stone[4]);
  c.rect(2, 3, 22, 19, P.crystal[1]); c.rect(2, 3, 22, 2, P.crystal[2]); c.rect(4, 6, 18, 12, P.night[0]);
  ['11101', '10110', '01111'].forEach((r, j) => [...r].forEach((b, i) => { if (b === '1' && !(f && i + j === 4)) c.rect(6 + i * 3, 8 + j * 3, 2, 1, P.crystal[3]); }));
  if (f) c.rect(18, 14, 2, 2, P.amber[3]); c.rect(18, 19, 3, 2, f ? P.breach[2] : P.breach[3]); return c.outline();
}
function sign(): Canvas { const c = new Canvas(26, 28); c.rect(11, 12, 4, 15, P.wood[2]); c.rect(14, 12, 1, 15, P.wood[1]); c.rect(2, 3, 22, 13, P.wood[3]); c.rect(2, 3, 22, 1, P.wood[4]); c.rect(2, 14, 22, 2, P.wood[1]); c.rect(5, 7, 13, 1, P.wood[0]); c.rect(5, 10, 9, 1, P.wood[0]); c.poly([[18, 6], [22, 9], [18, 12]], P.crystal[1]); return c.outline(); }
/** The board outside a building whose case is open: an envelope and its case number. */
function caseSign(): Canvas {
  const c = new Canvas(42, 42), T: Record<string, string[]> = { C: ['###', '#..', '#..', '#..', '###'], A: ['###', '#.#', '###', '#.#', '#.#'], S: ['###', '#..', '###', '..#', '###'], E: ['###', '#..', '##.', '#..', '###'], 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'] };
  c.rect(8, 28, 4, 13, P.wood[2]); c.rect(30, 28, 4, 13, P.wood[2]); c.rect(2, 3, 38, 27, P.wood[3]); c.rect(2, 3, 38, 1, P.wood[4]); c.rect(2, 28, 38, 2, P.wood[1]); c.rect(4, 6, 34, 21, P.cream[3]);
  [...'CASE 01'].forEach((ch, i) => T[ch]?.forEach((r, j) => [...r].forEach((b, k) => { if (b === '#') c.px(8 + i * 4 + k - (i > 4 ? 1 : 0), 8 + j, P.night[1]); })));
  envelope(c, 14, 15, 14, 10); return c.outline();
}
function lamp(): Canvas { const c = new Canvas(16, 42); c.rect(7, 13, 2, 27, P.night[2]); c.rect(5, 38, 6, 3, P.night[2]); c.rect(4, 3, 8, 11, P.night[1]); c.rect(5, 5, 6, 8, P.amber[3]); c.rect(6, 6, 2, 5, P.amber[4]); c.rect(3, 2, 10, 2, P.crystal[1]); return c.outline(); }
function lantern(): Canvas { const c = new Canvas(16, 36); c.rect(7, 4, 2, 30, P.wood[1]); c.rect(7, 4, 7, 2, P.wood[2]); c.rect(9, 8, 6, 9, P.pink[2]); c.rect(9, 10, 6, 5, P.amber[3]); c.rect(10, 11, 2, 3, P.amber[4]); return c.outline(); }
function bench(): Canvas { const c = new Canvas(34, 20); c.rect(3, 3, 28, 4, P.wood[3]); c.rect(3, 9, 28, 5, P.wood[2]); c.rect(3, 9, 28, 1, P.wood[4]); c.rect(5, 14, 3, 5, P.night[2]); c.rect(26, 14, 3, 5, P.night[2]); c.rect(5, 6, 2, 4, P.night[2]); c.rect(27, 6, 2, 4, P.night[2]); return c.outline(); }
function mailbox(): Canvas { const c = new Canvas(22, 32); c.rect(9, 18, 4, 13, P.wood[2]); c.rect(3, 6, 16, 13, P.red[2]); c.rect(4, 4, 14, 2, P.red[3]); c.rect(3, 6, 4, 13, P.red[3]); c.rect(15, 6, 4, 13, P.red[1]); c.rect(19, 5, 2, 8, P.amber[3]); envelope(c, 5, 8, 11, 8); return c.outline(); }
function runestone(): Canvas { const c = new Canvas(30, 42); c.ball(15, 24, 11, 17, P.slate, 4, 0.12); c.rect(4, 38, 22, 3, P.deepwood[1]); [[10, 14, 1, 6], [10, 14, 5, 1], [14, 17, 1, 4], [18, 20, 1, 6], [12, 26, 7, 1], [12, 26, 1, 5], [16, 29, 4, 1]].forEach(([x, y, w, h]) => c.rect(x!, y!, w!, h!, P.crystal[3])); return c.outline(); }
function loom(): Canvas { const c = new Canvas(38, 38); c.rect(4, 4, 3, 33, P.wood[2]); c.rect(31, 4, 3, 33, P.wood[1]); c.rect(2, 4, 34, 3, P.wood[3]); c.rect(4, 28, 30, 3, P.wood[2]); for (let i = 0; i < 12; i++) for (let y = 7; y < 28; y++) c.rect(8 + i * 2, y, 1, 1, y < 16 ? P.white : i % 4 < 2 ? P.pink[2] : P.crystal[2]); return c.outline(); }
function crates(): Canvas { const c = new Canvas(36, 34); const box = (x: number, y: number, s: number) => { c.rect(x - 1, y - 1, s + 2, s + 2, INK); c.rect(x, y, s, s, P.wood[3]); c.rect(x, y, s, 2, P.wood[4]); c.line(x + 2, y + 2, x + s - 3, y + s - 3, P.wood[1]); c.rect(x, y + s - 2, s, 2, P.wood[1]); c.rect(x + s - 2, y, 2, s, P.wood[2]); }; box(3, 18, 14); box(18, 17, 15); box(10, 3, 13); return c.outline(); }
function cart(): Canvas { const c = new Canvas(40, 34); crystalShape(c, 13, 18, 8, 13, P.crystal); crystalShape(c, 27, 18, 8, 12, P.purple); crystalShape(c, 20, 18, 9, 17, P.crystal); c.poly([[3, 14], [36, 14], [32, 28], [7, 28]], P.stone[1]); c.rect(3, 14, 34, 3, P.stone[3]); c.rect(8, 19, 2, 7, P.stone[0]); c.rect(29, 19, 2, 7, P.stone[0]); for (const x of [12, 28]) { c.ellipse(x, 28, 4, 4, INK); c.ellipse(x, 28, 2, 2, P.amber[2]); } return c.outline(); }
function cluster(): Canvas { const c = new Canvas(30, 32); crystalShape(c, 8, 30, 8, 16, P.purple); crystalShape(c, 22, 30, 8, 19, P.breach); crystalShape(c, 15, 31, 10, 27, P.purple); return c.outline(); }
function spool(): Canvas { const c = new Canvas(28, 28); c.ellipse(14, 20, 11, 6, P.wood[1]); c.rect(6, 8, 16, 12, P.amber[2]); for (let i = 0; i < 6; i++) c.rect(6, 9 + i * 2, 16, 1, P.amber[1]); c.ellipse(14, 7, 11, 5, P.wood[3]); c.ellipse(14, 7, 3, 1.5, P.wood[0]); return c.outline(); }
function boat(): Canvas {
  const c = new Canvas(56, 62); c.rect(27, 4, 2, 40, P.wood[1]); c.poly([[30, 5], [50, 34], [30, 34]], P.white); c.poly([[25, 10], [25, 34], [9, 34]], P.crystal[2]); crystalShape(c, 36, 30, 7, 13, P.crystal);
  c.poly([[3, 40], [53, 40], [45, 56], [11, 56]], P.red[2]); c.rect(3, 40, 50, 3, P.wood[4]); c.poly([[8, 50], [49, 50], [45, 56], [11, 56]], P.red[1]); return c.outline();
}
function smoke(f: number): Canvas { const c = new Canvas(14, 14), r = 2 + f; c.ellipse(7, 7, r, r, P.white, 210 - f * 45); return c; }
function butterfly(f: number, r: Ramp): Canvas { const c = new Canvas(9, 8); const w = f ? 1 : 3; c.rect(4 - w, 1, w, 3, r[3]); c.rect(5, 1, w, 3, r[3]); c.rect(4 - Math.min(w, 2), 4, Math.min(w, 2), 2, r[2]); c.rect(5, 4, Math.min(w, 2), 2, r[2]); c.rect(4, 1, 1, 6, INK); return c; }
function gull(f: number): Canvas { const c = new Canvas(18, 10); if (f) { c.line(1, 1, 8, 6, P.white); c.line(1, 2, 8, 7, P.stone[3]); c.line(16, 1, 9, 6, P.white); c.line(16, 2, 9, 7, P.stone[3]); } else { c.line(1, 7, 8, 5, P.white); c.line(16, 7, 9, 5, P.white); c.line(1, 8, 8, 6, P.stone[3]); c.line(16, 8, 9, 6, P.stone[3]); } c.rect(7, 5, 4, 3, P.white); return c; }
function glint(f: number): Canvas { const c = new Canvas(14, 5), w = [3, 7, 11, 6][f]!; c.rect(7 - w / 2, 2, w, 1, P.water[4]); if (f === 2) c.rect(5, 3, 4, 1, P.water[3]); return c; }
function shadow(w: number, h: number): Canvas { const c = new Canvas(w, h); c.ellipse(w / 2 - 0.5, h / 2 - 0.5, w / 2 - 1, h / 2 - 1, P.night[0], 80); return c; }
function mark(ch: 'alert' | 'talk' | 'lock' | 'open' | 'look'): Canvas {
  const c = new Canvas(20, 20);
  if (ch === 'lock' || ch === 'open') {
    const r = ch === 'lock' ? P.breach : P.crystal; c.rect(4, 9, 12, 9, r[2]); c.rect(4, 9, 12, 2, r[3]); c.rect(4, 16, 12, 2, r[1]); c.rect(9, 12, 2, 4, INK);
    const s = P.stone[3]; c.rect(6, 3, 8, 2, s); c.rect(5, 4, 2, 5, s); if (ch === 'lock') c.rect(13, 4, 2, 5, s); else c.rect(13, 4, 2, 2, s);
    return c.outline();
  }
  c.rect(2, 2, 16, 12, P.white); c.rect(1, 3, 18, 10, P.white); c.poly([[8, 13], [13, 13], [10, 17]], P.white);
  if (ch === 'alert') { c.rect(9, 4, 3, 5, P.breach[2]); c.rect(9, 10, 3, 2, P.breach[2]); }
  if (ch === 'talk') for (const x of [5, 9, 13]) c.rect(x, 7, 2, 2, INK);
  if (ch === 'look') { c.ellipse(9, 7, 3, 3, INK); c.ellipse(9, 7, 2, 2, P.crystal[3]); c.line(11, 9, 13, 11, INK); }
  return c.outline();
}
function spark(): Canvas { const c = new Canvas(5, 5); c.rect(2, 0, 1, 5, P.crystal[4]); c.rect(0, 2, 5, 1, P.crystal[4]); return c; }
function glow(): Canvas { const c = new Canvas(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const d = Math.hypot(x - 31.5, y - 31.5) / 32; if (d < 1) c.px(x, y, '#ffffff', Math.round((1 - Math.ceil(d * 5) / 5.5) * 255)); } return c; }

function petal(): Canvas { const c = new Canvas(4, 3); c.rect(0, 1, 3, 1, '#ffffff'); c.rect(1, 0, 3, 1, '#ffffff'); c.px(1, 2, '#ffffff'); return c; }
function cloud(): Canvas { const c = new Canvas(190, 90); for (let y = 0; y < 90; y++) for (let x = 0; x < 190; x++) { const n = noise(x / 28, y / 20, 5); if (((x - 95) / 90) ** 2 + ((y - 45) / 40) ** 2 + (n - 0.5) * 1.1 < 0.8) c.px(x, y, P.night[0], 34); } return c; }

export function props(): Record<string, Canvas> {
  const o: Record<string, Canvas> = {
    'tree-meadow-0': leafy(P.grass, 3), 'tree-meadow-1': leafy(P.grass, 21, P.red[2]), 'tree-cipher-0': pine(P.deepwood), 'tree-cipher-1': leafy(P.purple, 9),
    'tree-silk-0': willow(), 'tree-silk-1': leafy(P.jade, 14), 'tree-relay-0': pine(P.cool), 'tree-amber-0': leafy(P.gold, 31), 'tree-amber-1': leafy(P.red, 40), 'tree-amber-2': leafy(P.gold, 52, P.red[1]),
    'bush-green': bush(P.grass), 'bush-berry': bush(P.grass, P.red[2]), 'bush-gold': bush(P.gold), 'bush-teal': bush(P.deepwood, P.purple[4]), 'bush-jade': bush(P.jade, P.pink[3]),
    'rock-0': rock(P.stone, 3), 'rock-1': rock(P.slate, 8), sign: sign(), 'case-sign': caseSign(), lamp: lamp(), lantern: lantern(), bench: bench(), mailbox: mailbox(), runestone: runestone(), loom: loom(), crates: crates(), cart: cart(), cluster: cluster(), spool: spool(), boat: boat(),
    'shadow-s': shadow(18, 8), 'shadow-m': shadow(34, 12), spark: spark(), glow: glow(), petal: petal(), cloud: cloud(),
  };
  const fl = { red: P.red, pink: P.pink, amber: P.amber, blue: P.blue, purple: P.purple };
  for (const [k, r] of Object.entries(fl)) for (const f of [0, 1]) o[`flower-${k}-${f}`] = flower(r as Ramp, f);
  for (const [k, r] of Object.entries({ green: P.grass, teal: P.deepwood, gold: P.gold, jade: P.jade, cool: P.cool })) for (const f of [0, 1]) o[`tuft-${k}-${f}`] = tuft(r as Ramp, f);
  for (const f of [0, 1]) { o[`reed-${f}`] = reed(f); o[`terminal-${f}`] = terminal(f); o[`butterfly-a-${f}`] = butterfly(f, P.amber); o[`butterfly-b-${f}`] = butterfly(f, P.purple); o[`gull-${f}`] = gull(f); }
  for (const f of [0, 1, 2, 3]) { o[`crystal-${f}`] = crystal(f); o[`smoke-${f}`] = smoke(f); o[`glint-${f}`] = glint(f); }
  for (const m of ['alert', 'talk', 'lock', 'open', 'look'] as const) o[`mark-${m}`] = mark(m);
  return o;
}

/** The CYBERMINE wordmark: cut-stone letters over a crystal seam, with a pick for the crossbar of the brand mark. */
const GLYPHS: Record<string, string[]> = {
  C: ['.#####', '######', '##....', '##....', '##....', '##....', '######', '.#####'],
  Y: ['##..##', '##..##', '##..##', '######', '.####.', '..##..', '..##..', '..##..'],
  B: ['#####.', '##..##', '##..##', '#####.', '#####.', '##..##', '##..##', '#####.'],
  E: ['######', '######', '##....', '#####.', '#####.', '##....', '######', '######'],
  R: ['#####.', '######', '##..##', '##..##', '#####.', '####..', '##.##.', '##..##'],
  M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##', '##...##'],
  I: ['##', '##', '##', '##', '##', '##', '##', '##'],
  N: ['##..##', '###.##', '######', '######', '##.###', '##..##', '##..##', '##..##'],
};
export function logo(): Canvas {
  const S = 4, word = 'CYBERMINE'; let w = 0; for (const ch of word) w += (GLYPHS[ch]![0]!.length + 1) * S;
  const c = new Canvas(w + 28, 84), top = 34;
  for (const [x, h, r, wd] of [[22, 24, P.purple, 10], [40, 30, P.crystal, 12], [112, 26, P.purple, 11], [130, 32, P.crystal, 14], [148, 22, P.breach, 10], [210, 26, P.crystal, 11], [226, 20, P.purple, 9]] as [number, number, Ramp, number][]) crystalShape(c, x, top - 1, wd, h - 4, r);
  let x = 12;
  const cells: [number, number][] = [];
  for (const ch of word) { GLYPHS[ch]!.forEach((r, j) => [...r].forEach((b, i) => { if (b === '#') cells.push([x + i * S, top + j * S]); })); x += (GLYPHS[ch]![0]!.length + 1) * S; }
  for (const [X, Y] of cells) c.rect(X - 2, Y - 2, S + 4, S + 9, INK);
  for (const [X, Y] of cells) c.rect(X, Y, S, S + 5, P.amber[1]);
  for (const [X, Y] of cells) c.rect(X, Y + S, S, 2, P.amber[2]);
  const on = new Set(cells.map(([X, Y]) => X + ',' + Y));
  for (const [X, Y] of cells) {
    const row = (Y - top) / S; c.rect(X, Y, S, S, row < 3 ? P.white : row < 5 ? P.amber[4] : P.amber[3]);
    if (!on.has(X + ',' + (Y - S))) c.rect(X, Y, S, 1, '#ffffff'); if (!on.has(X + S + ',' + Y)) c.rect(X + S - 1, Y, 1, S, row < 4 ? P.cream[2] : P.amber[2]);
  }
  return c.outline();
}
export function emblem(): Canvas {
  const c = new Canvas(32, 32); c.rect(3, 1, 26, 30, P.night[1]); c.rect(1, 3, 30, 26, P.night[1]); c.rect(3, 2, 26, 1, P.night[3]);
  c.line(7, 26, 24, 9, P.wood[3]); c.line(8, 26, 25, 9, P.wood[2]); c.line(14, 6, 21, 7, P.stone[4]); c.line(21, 7, 26, 12, P.stone[4]); c.line(26, 12, 27, 19, P.stone[3]); c.line(14, 7, 21, 8, P.stone[3]); c.line(25, 13, 26, 19, P.stone[3]);
  crystalShape(c, 13, 25, 11, 20, P.crystal); return c;
}
