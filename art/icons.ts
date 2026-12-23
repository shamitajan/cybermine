/** Map symbols, the compass and other small interface art. */
import { Canvas } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';
import { crystalShape, envelope } from './buildings.ts';

function icon(draw: (c: Canvas) => void): Canvas { const c = new Canvas(18, 18); draw(c); return c.outline(); }

/** One symbol per building, matching its silhouette on the island. */
export const mapIcons: Record<string, () => Canvas> = {
  hq: () => icon((c) => { c.rect(2, 9, 14, 7, P.cream[3]); c.poly([[1, 9], [5, 5], [12, 5], [16, 9]], P.crystal[2]); c.rect(7, 11, 4, 5, P.blue[2]); crystalShape(c, 9, 6, 5, 5, P.crystal); }),
  inbox: () => icon((c) => { c.rect(3, 9, 12, 7, P.cream[3]); c.poly([[1, 9], [5, 3], [12, 3], [16, 9]], P.red[2]); c.rect(7, 12, 4, 4, P.blue[2]); envelope(c, 5, 4, 8, 6); }),
  cipher: () => icon((c) => { c.rect(5, 7, 8, 9, P.slate[3]); c.rect(11, 7, 2, 9, P.slate[2]); c.poly([[9, 1], [14, 7], [4, 7]], P.purple[2]); c.rect(5, 9, 8, 2, P.night[2]); c.px(6, 9, P.amber[3]); c.px(9, 10, P.crystal[3]); c.px(11, 9, P.amber[3]); c.rect(8, 13, 3, 3, P.purple[1]); }),
  web: () => icon((c) => { for (let i = 0; i < 14; i++) c.rect(2 + i, 9, 1, 7, i % 4 < 2 ? P.pink[2] : P.cream[3]); c.poly([[9, 2], [16, 9], [2, 9]], P.jade[2]); c.line(9, 3, 7, 8, P.pink[3]); c.line(9, 3, 12, 8, P.pink[3]); c.rect(2, 9, 14, 1, P.amber[2]); c.rect(7, 12, 4, 4, P.night[0]); }),
  network: () => icon((c) => { c.rect(2, 10, 14, 6, P.blue[3]); c.rect(2, 10, 14, 1, P.stone[4]); c.rect(7, 12, 4, 4, P.stone[2]); c.ellipse(6, 5, 4, 3, P.stone[4]); c.ellipse(6, 5, 2, 1, P.blue[4]); c.rect(6, 8, 1, 2, P.stone[1]); c.rect(13, 2, 1, 8, P.red[2]); c.px(13, 1, P.red[4]); }),
  evidence: () => icon((c) => { c.rect(3, 8, 12, 8, P.brick[2]); c.poly([[1, 8], [5, 4], [12, 4], [16, 8]], P.green[2]); c.ellipse(9, 6, 3, 3, P.amber[2]); c.ellipse(9, 6, 2, 2, P.white); c.px(9, 5, INK); c.px(9, 6, INK); c.px(10, 6, INK); c.rect(7, 12, 4, 4, P.green[1]); }),
  vault: () => icon((c) => { c.ellipse(9, 9, 7, 7, P.stone[2]); c.ellipse(9, 9, 5, 5, P.night[1]); c.ellipse(9, 9, 4, 2, P.breach[2]); c.rect(9, 7, 1, 5, INK); }),
};

/** A resident's head at half size, for the map. */
export function miniHead(src: Canvas, top: number): Canvas {
  const c = new Canvas(14, 13);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 12; x++) { const i = ((top + y * 2) * src.w + x * 2) * 4; if (src.d[i + 3] === 255) c.d.set(src.d.subarray(i, i + 4), ((y + 1) * 14 + x + 1) * 4); }
  return c.outline();
}

export function flag(): Canvas { const c = new Canvas(14, 18); c.rect(3, 2, 2, 14, P.wood[1]); c.poly([[5, 2], [12, 5], [5, 9]], P.amber[2]); c.line(5, 2, 11, 5, P.amber[4]); return c.outline(); }
export function star(): Canvas { const c = new Canvas(12, 12); c.sprite(1, 1, ['....#.....', '...##.....', '...###....', '##########', '.########.', '..######..', '..######..', '.###..###.', '.#......#.'], { '#': P.amber[3] }); c.rect(4, 3, 2, 3, P.amber[4]); return c.outline(); }
export function youArrow(): Canvas { const c = new Canvas(13, 13); c.poly([[6, 1], [10, 10], [6, 8], [2, 10]], P.crystal[2]); c.poly([[6, 1], [6, 8], [2, 10]], P.crystal[4]); return c.outline(); }

/** Compass housing. The needle and the destination pip are separate so they can move. */
export function compassFace(): Canvas {
  const c = new Canvas(46, 46), m = 22.5;
  c.ellipse(m, m, 21, 21, INK); c.ellipse(m, m, 20, 20, P.amber[1]); c.ellipse(m, m - 0.5, 19, 19, P.amber[2]); c.ellipse(m - 1, m - 1, 18, 18, P.amber[3]);
  c.ellipse(m, m, 17, 17, INK); c.ellipse(m, m, 16, 16, P.night[1]); c.ellipse(m, m, 9, 9, P.night[2]);
  for (let i = 0; i < 16; i++) if (i % 4) { const a = (i * Math.PI) / 8; c.px(m + Math.cos(a) * 14, m + Math.sin(a) * 14, i % 2 ? P.night[3] : P.crystal[2]); }
  const L: Record<string, [number, number, string[], string]> = {
    N: [20, 7, ['#...#', '##..#', '#.#.#', '#..##', '#...#'], P.breach[3]], S: [21, 34, ['####', '#...', '####', '...#', '####'], P.white],
    E: [34, 20, ['####', '#...', '###.', '#...', '####'], P.white], W: [7, 20, ['#...#', '#...#', '#.#.#', '##.##', '#...#'], P.white],
  };
  for (const [x, y, rows, col] of Object.values(L)) c.sprite(x, y, rows, { '#': col });
  return c;
}
/** Needle for one of eight headings, clockwise from north. */
export function compassNeedle(i: number): Canvas {
  const c = new Canvas(46, 46), m = 22.5, a = (i * Math.PI) / 4, dx = Math.sin(a), dy = -Math.cos(a);
  const tip: [number, number] = [m + dx * 10, m + dy * 10], tail: [number, number] = [m - dx * 7, m - dy * 7], l: [number, number] = [m - dy * 3.4, m + dx * 3.4], r: [number, number] = [m + dy * 3.4, m - dx * 3.4];
  c.poly([tail, l, r], P.stone[2]); c.poly([tip, l, r], P.crystal[3]); c.line(m, m, tip[0], tip[1], P.crystal[4]);
  c.outline(); c.ellipse(m, m, 1.5, 1.5, P.amber[3]); return c;
}
export function pip(r: Ramp): Canvas { const c = new Canvas(9, 9); c.poly([[4, 1], [7, 4], [4, 7], [1, 4]], r[3]); c.px(3, 3, r[4]); c.px(4, 2, r[4]); return c.outline(); }
/** A bouncing arrow over a building entrance. */
export function doorArrow(r: Ramp): Canvas { const c = new Canvas(16, 14); c.rect(6, 1, 4, 5, r[2]); c.poly([[2, 6], [13, 6], [8, 12]], r[2]); c.rect(6, 1, 2, 5, r[3]); c.line(3, 6, 7, 10, r[4]); return c.outline(); }
/** A chevron that circles the player, pointing along the route. One of sixteen bearings. */
export function guide(i: number): Canvas {
  const c = new Canvas(15, 15), a = (i * Math.PI) / 8, dx = Math.sin(a), dy = -Math.cos(a), m = 7;
  c.poly([[m + dx * 5, m + dy * 5], [m - dx * 3 - dy * 4.5, m - dy * 3 + dx * 4.5], [m - dx * 0.5, m - dy * 0.5], [m - dx * 3 + dy * 4.5, m - dy * 3 - dx * 4.5]], P.amber[3]); return c.outline();
}
export function trophy(on: boolean): Canvas { const c = new Canvas(18, 18), r = on ? P.amber : P.stone; c.rect(5, 2, 8, 7, r[2]); c.rect(5, 2, 2, 7, r[4]); c.rect(3, 3, 2, 4, r[1]); c.rect(13, 3, 2, 4, r[1]); c.rect(6, 9, 6, 1, r[1]); c.rect(8, 10, 2, 3, r[2]); c.rect(5, 13, 8, 3, P.wood[2]); c.rect(5, 13, 8, 1, P.wood[4]); return c.outline(); }
export function mapScroll(): Canvas { const c = new Canvas(18, 18); c.rect(2, 3, 14, 12, P.sand[3]); c.rect(6, 3, 1, 12, P.sand[1]); c.rect(11, 3, 1, 12, P.sand[1]); c.ellipse(5, 9, 2, 3, P.grass[2]); c.ellipse(11, 8, 3, 3, P.grass[2]); c.line(4, 12, 12, 7, P.red[2]); c.px(12, 6, P.red[2]); return c.outline(); }
export function folder(): Canvas { const c = new Canvas(18, 18); c.rect(2, 4, 6, 3, P.amber[1]); c.rect(2, 6, 14, 9, P.amber[2]); c.rect(2, 6, 14, 1, P.amber[4]); c.rect(5, 9, 8, 3, P.white); c.rect(6, 10, 5, 1, P.stone[1]); return c.outline(); }
export function pauseBars(): Canvas { const c = new Canvas(18, 18); c.rect(4, 3, 4, 12, P.crystal[2]); c.rect(10, 3, 4, 12, P.crystal[2]); c.rect(4, 3, 1, 12, P.crystal[4]); c.rect(10, 3, 1, 12, P.crystal[4]); return c.outline(); }

/** Small pictures for the story board in Case 05. */
export const cardPictures: Record<string, () => Canvas> = (() => {
  const scene = (sky: string, ground: string, draw: (c: Canvas) => void) => () => { const c = new Canvas(48, 26); c.rect(0, 0, 48, 26, INK); c.rect(1, 1, 46, 24, sky); c.rect(1, 20, 46, 5, ground); draw(c); return c; };
  const stars = (c: Canvas) => { for (const [x, y] of [[5, 4], [13, 8], [36, 3], [43, 9], [24, 5]] as const) c.px(x, y, P.amber[4]); };
  const urn = (c: Canvas, x: number, r: string) => { c.rect(x - 1, 7, 13, 2, P.amber[3]); c.rect(x + 3, 4, 5, 3, P.amber[2]); c.rect(x, 9, 11, 11, P.amber[2]); c.rect(x, 9, 3, 11, P.amber[4]); c.rect(x + 9, 9, 2, 11, P.amber[1]); c.rect(x + 3, 11, 6, 4, INK); c.px(x + 4, 12, r); c.px(x + 7, 12, r); };
  const page = (c: Canvas, x: number, y: number) => { c.rect(x, y, 10, 12, P.white); c.rect(x, y, 10, 2, P.breach[3]); for (let i = 0; i < 3; i++) c.rect(x + 2, y + 4 + i * 2, 6 - (i % 2) * 2, 1, i === 1 ? P.breach[2] : P.stone[1]); };
  return {
    bell: scene(P.night[1], P.sand[0], (c) => { stars(c); c.rect(16, 3, 16, 2, P.wood[2]); c.rect(16, 3, 2, 17, P.wood[2]); c.rect(30, 3, 2, 17, P.wood[2]); c.poly([[22, 7], [26, 7], [29, 16], [19, 16]], P.amber[2]); c.rect(21, 8, 2, 7, P.amber[4]); c.rect(18, 16, 12, 2, P.amber[3]); c.rect(23, 18, 2, 2, P.wood[1]); for (const [x, y] of [[11, 8], [9, 12], [36, 8], [38, 12]] as const) c.rect(x, y, 2, 3, P.amber[3]); }),
    letter: scene(P.crystal[0], P.wood[2], (c) => { c.rect(13, 6, 22, 14, P.white); c.line(13, 6, 24, 14, P.stone[2]); c.line(34, 6, 24, 14, P.stone[2]); c.rect(22, 12, 4, 4, P.breach[2]); c.px(23, 13, P.breach[4]); c.rect(38, 12, 2, 8, P.amber[2]); c.ellipse(39, 10, 3, 2, P.amber[4]); }),
    gate: scene(P.night[1], P.grass[0], (c) => { stars(c); c.rect(10, 6, 5, 14, P.stone[2]); c.rect(33, 6, 5, 14, P.stone[2]); c.rect(9, 5, 7, 2, P.stone[4]); c.rect(32, 5, 7, 2, P.stone[4]); c.poly([[15, 7], [20, 10], [20, 22], [15, 20]], P.wood[3]); c.poly([[28, 10], [33, 7], [33, 20], [28, 22]], P.wood[3]); c.rect(20, 11, 8, 9, P.night[0]); c.rect(22, 14, 1, 1, P.breach[3]); c.rect(25, 14, 1, 1, P.breach[3]); }),
    urn: scene(P.blue[1], P.wood[2], (c) => { urn(c, 27, P.breach[3]); c.rect(8, 5, 11, 15, P.wood[1]); c.rect(10, 7, 9, 13, P.night[0]); c.rect(13, 11, 1, 1, P.breach[3]); c.rect(16, 11, 1, 1, P.breach[3]); }),
    silka: scene(P.green[1], P.pink[0], (c) => { for (let i = 0; i < 5; i++) { c.rect(6 + i * 7, 11, 6, 8, i < 3 ? P.white : P.amber[3]); c.rect(8 + i * 7, 14, 2, 2, INK); } c.rect(17, 2, 13, 7, P.night[0]); c.rect(19, 4, 6, 1, P.breach[3]); c.rect(19, 6, 9, 1, P.breach[3]); c.rect(42, 13, 3, 4, P.amber[2]); }),
    beat: scene(P.night[0], P.night[2], (c) => { urn(c, 4, P.breach[3]); for (let i = 0; i < 26; i++) { const k = i % 13, y = k === 4 ? 6 : k === 5 ? 16 : k === 3 || k === 6 ? 13 : 11; c.rect(19 + i, y, 1, 2, P.breach[2]); } }),
    page: scene(P.green[0], P.wood[2], (c) => { for (let i = 0; i < 4; i++) c.rect(8, 17 - i * 3, 17, 3, i % 2 ? P.cream[2] : P.white); page(c, 27, 5); c.rect(10, 3, 12, 3, P.amber[3]); }),
    stick: scene(P.night[1], P.grass[1], (c) => { stars(c); c.rect(33, 5, 2, 16, P.stone[1]); c.ellipse(34, 5, 3, 3, P.amber[3]); c.rect(12, 14, 14, 6, P.purple[2]); c.rect(12, 14, 14, 1, P.purple[4]); c.rect(8, 15, 4, 4, P.stone[3]); c.rect(15, 16, 8, 2, P.white); }),
    label: scene(P.blue[0], P.wood[2], (c) => { page(c, 12, 6); c.rect(26, 7, 14, 10, P.white); c.rect(26, 7, 14, 3, P.red[2]); c.rect(29, 12, 2, 4, INK); c.rect(33, 12, 1, 4, INK); c.rect(35, 12, 1, 4, INK); c.rect(33, 14, 3, 1, INK); }),
    tea: scene(P.jade[1], P.wood[3], (c) => { c.rect(17, 11, 12, 9, P.white); c.rect(17, 11, 12, 1, P.amber[1]); c.rect(29, 13, 3, 4, P.white); c.rect(29, 14, 2, 2, P.jade[1]); c.rect(14, 20, 18, 1, P.stone[3]); for (const x of [20, 25]) { c.rect(x, 6, 1, 2, P.white); c.rect(x + 1, 4, 1, 2, P.white); } }),
    cart: scene(P.brick[1], P.wood[1], (c) => { c.rect(12, 13, 22, 3, P.amber[2]); c.rect(12, 13, 22, 1, P.amber[4]); c.rect(12, 7, 2, 9, P.amber[1]); page(c, 18, 2); for (const x of [16, 30]) { c.ellipse(x, 19, 3, 3, INK); c.ellipse(x, 19, 2, 2, P.stone[3]); } for (let i = 0; i < 3; i++) c.rect(3, 9 + i * 4, 6 - i, 1, P.brick[4]); c.ellipse(43, 10, 3, 6, P.purple[1]); c.ellipse(43, 10, 1, 2, P.breach[2]); }),
  };
})();
