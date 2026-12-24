/** `npm run art` - regenerates every image in public/assets and src/generated/world.json. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Canvas } from './canvas.ts';
import { encodePng } from './png.ts';
import { buildings } from './buildings.ts';
import { LOOKS, drawBolt, drawByte, drawCharacter, drawPortrait, type Dir } from './characters.ts';
import { emblem, logo, props } from './props.ts';
import { paintWorld } from './ground.ts';
import { P, type Ramp } from './palette.ts';
import { cardPictures, compassFace, compassNeedle, doorArrow, flag, folder, guide, mapIcons, mapScroll, miniHead, pauseBars, pip, star, trophy, youArrow } from './icons.ts';
import { canister, caveIn, cipherRoom, evidenceRoom, furniture, inboxRoom, key, lodeEye, networkRoom, vaultRoom, webRoom, wordLock } from './rooms.ts';
import { layout as inboxLayout } from '../src/challenges/inbox/room.ts';
import { layout as cipherLayout } from '../src/challenges/cipher/room.ts';
import { layout as webLayout } from '../src/challenges/web/room.ts';
import { layout as networkLayout } from '../src/challenges/network/room.ts';
import { layout as evidenceLayout } from '../src/challenges/evidence/room.ts';
import { layout as vaultLayout } from '../src/challenges/vault/room.ts';
import { ROOMS } from '../src/content/rooms.ts';

const OUT = new URL('../public/assets/', import.meta.url), GEN = new URL('../src/generated/', import.meta.url);
mkdirSync(new URL('portraits/', OUT), { recursive: true }); mkdirSync(GEN, { recursive: true });
const save = (name: string, c: Canvas) => writeFileSync(new URL(name, OUT), encodePng(c.w, c.h, c.d));
function scaled(c: Canvas, s: number): Canvas { const o = new Canvas(c.w * s, c.h * s); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (Math.floor(y / s) * c.w + Math.floor(x / s)) * 4; o.d.set(c.d.subarray(i, i + 4), (y * o.w + x) * 4); } return o; }

const sprites: Record<string, Canvas> = { ...props(), ...furniture() };
for (const [k, f] of Object.entries(buildings)) sprites[`building-${k}`] = f();
sprites['pip-look'] = pip(P.crystal); sprites['pip-new'] = pip(P.amber); sprites['door-locked'] = doorArrow(P.breach); sprites['door-open'] = doorArrow(P.crystal); sprites['door-solved'] = doorArrow(P.amber); sprites['goal-flag'] = flag();
for (let i = 0; i < 16; i++) sprites[`guide-${i}`] = guide(i);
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
// The field map: the painted island at quarter size, with its woods and paths kept legible
const CHART = 4, chart = new Canvas(320, 240);
for (let j = 0; j < 240; j++) for (let i = 0; i < 320; i++) { const s = ((j * CHART + 2) * 1280 + i * CHART + 2) * 4; chart.d.set(w.ground.d.subarray(s, s + 4), (j * 320 + i) * 4); }
const CROWN: [RegExp, Ramp][] = [[/cipher-1/, P.purple], [/cipher/, P.deepwood], [/silk-0/, P.pink], [/silk/, P.jade], [/relay/, P.cool], [/amber-1/, P.red], [/amber/, P.gold], [/tree/, P.grass]];
for (const [name, X, Y] of [...w.scenery].sort((a, b) => a[2] - b[2])) {
  const r = name.startsWith('tree') && CROWN.find(([re]) => re.test(name))?.[1]; if (!r) continue;
  const i = Math.round(X / CHART), j = Math.round(Y / CHART); chart.rect(i - 2, j - 6, 5, 5, r[0]); chart.rect(i - 1, j - 7, 3, 1, r[0]); chart.rect(i - 1, j - 6, 3, 4, r[2]); chart.rect(i - 1, j - 6, 2, 1, r[4]); chart.px(i, j - 1, P.wood[1]);
}
mkdirSync(new URL('ui/', OUT), { recursive: true });
save('ui/chart.png', chart);
for (const [k, f] of Object.entries(mapIcons)) save(`ui/map-${k}.png`, f());
for (const [k, f] of Object.entries(cardPictures)) save(`ui/card-${k}.png`, f());
for (const k of ['chief', ...ROOMS.map((r) => r.keeper)]) save(`ui/head-${k}.png`, miniHead(sprites[`${k}-down-0`]!, k === 'bolt' ? 5 : 4));
for (const [k, c] of Object.entries({ flag: flag(), star: star(), you: youArrow(), compass: compassFace(), 'pip-goal': pip(P.amber), 'btn-map': mapScroll(), 'btn-case': folder(), 'btn-pause': pauseBars(), 'trophy-on': trophy(true), 'trophy-off': trophy(false) })) save(`ui/${k}.png`, c);
for (let i = 0; i < 8; i++) save(`ui/needle-${i}.png`, compassNeedle(i));
save('ui/key.png', key(P.amber)); save('ui/lock.png', wordLock()); save('ui/canister.png', canister());
save('room-inbox.png', inboxRoom(inboxLayout)); save('room-cipher.png', cipherRoom(cipherLayout)); save('room-web.png', webRoom(webLayout)); save('room-network.png', networkRoom(networkLayout)); save('room-evidence.png', evidenceRoom(evidenceLayout)); save('room-vault.png', vaultRoom(vaultLayout));
save('ui/cavein.png', caveIn());
for (const [name, well] of [['lode', true], ['lodesick', false]] as const) {
  save(`ui/${name}.png`, lodeEye(0, well));
  // The lens alone, close enough to fill a portrait
  const face = lodeEye(0, well), p = new Canvas(56, 56), k = well ? P.crystal : P.purple; p.rect(0, 0, 56, 56, k[0]); for (let i = 0; i < 56; i += 8) p.rect(0, i, 56, 1, k[1]); p.blit(face, -16, -5); save(`portraits/${name}.png`, p);
}
console.log(`art: ${at.length} sprites, atlas ${SIZE}x${atlas.h}, ${w.scenery.length} scenery pieces`);
