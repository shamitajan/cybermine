/** `npm run art` - regenerates every image in public/assets and src/generated/world.json. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Canvas } from './canvas.ts';
import { encodePng } from './png.ts';
import { buildings } from './buildings.ts';
import { LOOKS, drawBolt, drawByte, drawCharacter, drawPortrait, type Dir } from './characters.ts';
import { emblem, logo, props } from './props.ts';
import { paintWorld } from './ground.ts';
import { P, type Ramp } from './palette.ts';

const OUT = new URL('../public/assets/', import.meta.url), GEN = new URL('../src/generated/', import.meta.url);
mkdirSync(new URL('portraits/', OUT), { recursive: true }); mkdirSync(GEN, { recursive: true });
const save = (name: string, c: Canvas) => writeFileSync(new URL(name, OUT), encodePng(c.w, c.h, c.d));
function scaled(c: Canvas, s: number): Canvas { const o = new Canvas(c.w * s, c.h * s); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (Math.floor(y / s) * c.w + Math.floor(x / s)) * 4; o.d.set(c.d.subarray(i, i + 4), (y * o.w + x) * 4); } return o; }

const sprites: Record<string, Canvas> = props();
for (const [k, f] of Object.entries(buildings)) sprites[`building-${k}`] = f();
const dirs: Dir[] = ['down', 'up', 'side'];
const cast: Record<string, (d: Dir, s: number, blink?: boolean) => Canvas> = { bolt: drawBolt, byte: drawByte };
for (const [k, l] of Object.entries(LOOKS)) cast[k] = (d, s, b) => drawCharacter(l, d, s, b);
for (const [k, draw] of Object.entries(cast)) { for (const d of dirs) for (let s = 0; s < 4; s++) sprites[`${k}-${d}-${s}`] = draw(d, s); sprites[`${k}-blink`] = draw('down', 0, true); }

const backs: Record<string, Ramp> = { player: P.crystal, chief: P.amber, pip: P.red, quill: P.crystal, silka: P.jade, patch: P.blue, wren: P.brick, bolt: P.purple, juno: P.water, fen: P.grass, dot: P.pink, byte: P.amber };
for (const [k, r] of Object.entries(backs)) save(`portraits/${k}.png`, drawPortrait(sprites[`${k}-down-0`]!, r, k === 'byte' ? 11 : LOOKS[k]?.small ? 4 : 1));

// Shelf-pack the atlas in Phaser's JSON hash format
const SIZE = 1024, order = Object.entries(sprites).sort((a, b) => b[1].h - a[1].h || (a[0] < b[0] ? -1 : 1));
let x = 1, y = 1, row = 0; const at: [string, Canvas, number, number][] = [];
for (const [n, c] of order) { if (x + c.w + 1 > SIZE) { x = 1; y += row + 1; row = 0; } at.push([n, c, x, y]); x += c.w + 1; row = Math.max(row, c.h); }
const atlas = new Canvas(SIZE, y + row + 1), frames: Record<string, unknown> = {};
for (const [n, c, X, Y] of at) { atlas.blit(c, X, Y); frames[n] = { frame: { x: X, y: Y, w: c.w, h: c.h }, rotated: false, trimmed: false, sourceSize: { w: c.w, h: c.h }, spriteSourceSize: { x: 0, y: 0, w: c.w, h: c.h } }; }
save('atlas.png', atlas); writeFileSync(new URL('atlas.json', OUT), JSON.stringify({ frames, meta: { image: 'atlas.png', size: { w: SIZE, h: atlas.h }, scale: '1' } }));

const w = paintWorld(); save('ground.png', w.ground); w.foam.forEach((c, i) => save(`foam-${i}.png`, c));
writeFileSync(new URL('world.json', GEN), JSON.stringify({ solid: w.solid, scenery: w.scenery, blockers: w.blockers, glints: w.glints }));
save('logo.png', logo()); save('icon.png', scaled(emblem(), 2));
for (const k of ['lock', 'open']) save(`mark-${k}.png`, sprites[`mark-${k}`]!);
// A small painted chart of the island for the field map
const chart = new Canvas(320, 240); for (let j = 0; j < 240; j++) for (let i = 0; i < 320; i++) { const s = ((j * 4 + 2) * 1280 + i * 4 + 2) * 4; chart.d.set(w.ground.d.subarray(s, s + 4), (j * 320 + i) * 4); }
save('chart.png', chart);
console.log(`art: ${at.length} sprites, atlas ${SIZE}x${atlas.h}, ${w.scenery.length} scenery pieces`);
