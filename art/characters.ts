import { Canvas } from './canvas.ts';
import { INK, P, type Ramp } from './palette.ts';

export const CHAR_W = 24;
export const CHAR_H = 34;
export type Dir = 'down' | 'up' | 'side';
export type Hat = 'none' | 'helmet' | 'cap' | 'wizard' | 'bun' | 'beanie' | 'straw' | 'flower';

export interface Look {
  skin: [string, string];
  hair: Ramp;
  top: Ramp;
  legs: Ramp;
  hat: Hat;
  hatRamp?: Ramp;
  long?: boolean;
  beard?: boolean;
  glasses?: boolean;
  coat?: boolean;
  scarf?: Ramp;
  small?: boolean;
}

const tone = { light: ['#f8cfa4', '#dd9f78'], tan: ['#e0a878', '#b97a55'], brown: ['#a96b48', '#7f4a38'], deep: ['#74453a', '#54303a'] } as Record<string, [string, string]>;

export const LOOKS: Record<string, Look> = {
  player: { skin: tone.tan!, hair: ['#2a1e3a', '#3d2a4a', '#573a5c', '#765072', '#946a8a'], top: P.crystal, legs: P.night, hat: 'helmet', hatRamp: P.amber, scarf: P.red },
  chief: { skin: tone.brown!, hair: ['#4b4a63', '#6d6d85', '#9696a8', '#c0c0ca', '#e4e4e4'], top: P.blue, legs: P.night, hat: 'bun', coat: true, scarf: P.amber },
  pip: { skin: tone.light!, hair: P.brick, top: P.cream, legs: P.blue, hat: 'cap', hatRamp: P.blue, scarf: P.red },
  quill: { skin: tone.light!, hair: ['#8b86a8', '#aaa6c0', '#cdcbd8', '#e8e6ea', '#ffffff'], top: P.purple, legs: P.purple, hat: 'wizard', hatRamp: P.purple, beard: true, glasses: true, coat: true },
  silka: { skin: tone.deep!, hair: P.night, top: P.pink, legs: P.jade, hat: 'flower', hatRamp: P.amber, long: true, coat: true },
  patch: { skin: tone.tan!, hair: P.wood, top: P.amber, legs: P.blue, hat: 'beanie', hatRamp: P.blue, beard: true },
  wren: { skin: tone.brown!, hair: P.wood, top: P.green, legs: P.wood, hat: 'none', long: true, glasses: true, coat: true },
  juno: { skin: tone.deep!, hair: P.night, top: P.blue, legs: P.cream, hat: 'straw', hatRamp: P.sand },
  fen: { skin: tone.light!, hair: P.gold, top: P.green, legs: P.wood, hat: 'straw', hatRamp: P.gold },
  dot: { skin: tone.tan!, hair: P.brick, top: P.amber, legs: P.purple, hat: 'bun', small: true },
};

/** step: 0 rest, 1 left stride, 2 rest, 3 right stride. */
export function drawCharacter(l: Look, dir: Dir, step: number, blink = false): Canvas {
  const c = new Canvas(CHAR_W, CHAR_H);
  const s = l.small ? 3 : 0;
  const stride = step === 1 ? 1 : step === 3 ? -1 : 0;
  const bob = stride ? 1 : 0;
  const foot = 32;
  const bodyTop = 20 + s;
  const headTop = 8 + s - bob;

  // Legs
  const boot = l.legs === P.night ? P.wood[1] : P.night[1];
  const leg = (x: number, lift: number, shift: number) => {
    const top = 26;
    c.rect(x + shift, top, 3, foot - top - 1 - lift, l.legs[2]);
    c.rect(x + shift + 2, top, 1, foot - top - 1 - lift, l.legs[1]);
    c.rect(x + shift, foot - 2 - lift, 3, 2, boot);
  };
  if (dir === 'side') {
    leg(10, stride > 0 ? 1 : 0, stride * 2);
    leg(11, stride < 0 ? 1 : 0, -stride * 2);
    if (stride) c.px(stride > 0 ? 15 : 9, foot - 1, boot);
  } else {
    leg(8, stride > 0 ? 2 : 0, 0);
    leg(13, stride < 0 ? 2 : 0, 0);
  }

  // Torso
  const bw = dir === 'side' ? 8 : 10, bx = 12 - bw / 2;
  const by = bodyTop - bob, bh = l.coat ? 9 - s : 7 - s;
  c.rect(bx, by, bw, bh, l.top[2]);
  c.rect(bx, by, 2, bh, l.top[3]);
  c.rect(bx + bw - 2, by, 2, bh, l.top[1]);
  c.rect(bx, by + bh - 1, bw, 1, l.top[1]);
  if (l.coat) { c.rect(bx - 1, by + bh - 3, 1, 3, l.top[2]); c.rect(bx + bw, by + bh - 3, 1, 3, l.top[1]); }
  if (dir === 'down') {
    c.rect(11, by + 2, 2, bh - 2, l.coat ? l.top[4] : l.top[1]);
    if (l === LOOKS.player) { c.px(14, by + 3, P.amber[4]); c.px(15, by + 3, P.amber[3]); c.px(14, by + 4, P.amber[2]); }
  }
  if (dir === 'up' && l === LOOKS.player) { c.rect(9, by + 1, 6, 5, P.wood[2]); c.rect(9, by + 1, 6, 1, P.wood[3]); c.rect(11, by + 3, 2, 1, P.amber[3]); }

  // Arms
  const arm = (x: number, dy: number, r: string) => {
    c.rect(x, by + 1 + dy, 2, 5 - Math.min(s, 1), r);
    c.rect(x, by + 6 + dy - Math.min(s, 1), 2, 1, l.skin[0]);
  };
  if (dir === 'side') {
    c.rect(11 - stride * 2, by + 2, 3, 4, l.top[1]);
    c.rect(11 - stride * 2, by + 6, 2, 1, l.skin[0]);
  } else {
    arm(bx - 2, stride > 0 ? -1 : 0, l.top[3]);
    arm(bx + bw, stride < 0 ? -1 : 0, l.top[1]);
  }
  if (l.scarf) {
    c.rect(bx, by - 1, bw, 2, l.scarf[2]);
    c.rect(bx, by, bw, 1, l.scarf[1]);
    if (dir === 'side') c.rect(bx - 2 - (stride ? 1 : 0), by, 3, 2, l.scarf[2]);
    if (dir === 'down') c.rect(8, by + 1, 2, 3, l.scarf[2]);
  }

  // Head: 14 wide, 11 high
  const hx = 5, hy = headTop;
  c.rect(hx + 1, hy, 12, 12, l.skin[0]);
  c.rect(hx, hy + 2, 14, 8, l.skin[0]);
  c.rect(hx + 1, hy + 11, 12, 1, l.skin[1]);
  const eye = (x: number) => {
    if (blink) { c.rect(x, hy + 8, 2, 1, INK); return; }
    c.rect(x, hy + 6, 2, 3, INK); c.px(x, hy + 6, P.white);
  };
  if (dir === 'down') {
    eye(hx + 3); eye(hx + 9);
    c.px(hx + 1, hy + 9, '#ef8d7c'); c.px(hx + 12, hy + 9, '#ef8d7c');
    c.rect(hx + 6, hy + 10, 2, 1, l.skin[1]);
  } else if (dir === 'side') {
    eye(hx + 10); c.px(hx + 14, hy + 8, l.skin[0]); c.px(hx + 9, hy + 9, '#ef8d7c');
  }
  if (l.beard && dir !== 'up') {
    const from = dir === 'side' ? 6 : 0;
    c.rect(hx + from + 1, hy + 9, 12 - from, 3, l.hair[3]);
    c.rect(hx + from + 3, hy + 12, 8 - from / 2, l.hat === 'wizard' ? 3 : 1, l.hair[2]);
    if (dir === 'down') c.rect(hx + 6, hy + 10, 2, 1, l.skin[1]);
  }

  // Hair
  const [, h1, h2, h3] = l.hair;
  c.rect(hx + 1, hy - 1, 12, 4, h2); c.rect(hx, hy + 1, 14, 3, h2);
  c.rect(hx + 2, hy - 1, 6, 1, h3); c.rect(hx + 2, hy, 3, 1, h3);
  if (dir === 'up') {
    c.rect(hx, hy + 1, 14, 9, h2); c.rect(hx + 1, hy + 9, 12, 2, h1); c.rect(hx + 11, hy + 2, 3, 7, h1);
  } else if (dir === 'side') {
    c.rect(hx, hy + 2, 6, 7, h2); c.rect(hx, hy + 6, 4, 3, h1); c.rect(hx + 12, hy + 3, 2, 1, h1);
  } else {
    c.rect(hx, hy + 3, 2, 4, h2); c.rect(hx + 12, hy + 3, 2, 4, h1);
    c.px(hx + 4, hy + 4, h2); c.px(hx + 5, hy + 4, h2); c.px(hx + 9, hy + 4, h1);
  }
  if (l.long) {
    if (dir === 'up') c.rect(hx, hy + 8, 14, 7, h1);
    else if (dir === 'side') c.rect(hx - 1, hy + 4, 5, 11, h1);
    else { c.rect(hx - 1, hy + 4, 2, 10, h2); c.rect(hx + 13, hy + 4, 2, 10, h1); }
  }
  if (l.glasses && dir !== 'up') {
    const g = P.amber[1];
    const ring = (x: number) => { c.rect(x, hy + 5, 4, 1, g); c.rect(x, hy + 9, 4, 1, g); c.px(x - 1, hy + 7, g); c.px(x + 4, hy + 7, g); };
    if (dir === 'down') { ring(hx + 2); ring(hx + 8); } else ring(hx + 9);
  }

  // Hats
  const r = l.hatRamp ?? l.hair;
  switch (l.hat) {
    case 'helmet':
      c.rect(hx + 2, hy - 4, 10, 2, r[3]); c.rect(hx + 1, hy - 2, 12, 3, r[2]); c.rect(hx, hy, 14, 2, r[2]);
      c.rect(hx + 2, hy - 4, 5, 1, r[4]); c.rect(hx + 11, hy - 2, 2, 3, r[1]); c.rect(hx - 1, hy + 2, 16, 1, r[1]);
      c.rect(hx + 6, hy - 4, 2, 5, r[3]);
      if (dir === 'down') { c.rect(hx + 5, hy - 2, 4, 4, INK); c.rect(hx + 6, hy - 1, 2, 2, P.crystal[4]); }
      if (dir === 'side') { c.rect(hx + 13, hy - 2, 2, 4, INK); c.rect(hx + 15, hy - 1, 1, 2, P.crystal[4]); }
      break;
    case 'cap':
      c.rect(hx + 1, hy - 3, 12, 4, r[2]); c.rect(hx, hy - 1, 14, 3, r[2]); c.rect(hx + 2, hy - 3, 5, 1, r[3]);
      if (dir === 'down') { c.rect(hx, hy + 2, 14, 2, r[1]); c.rect(hx + 5, hy - 1, 4, 3, P.white); c.px(hx + 6, hy, r[1]); c.px(hx + 7, hy, r[1]); }
      if (dir === 'side') c.rect(hx + 9, hy + 2, 9, 2, r[1]);
      break;
    case 'wizard':
      c.rect(hx - 2, hy + 1, 18, 2, r[1]); c.rect(hx - 1, hy, 16, 1, r[2]); c.rect(hx + 1, hy - 3, 12, 3, r[2]);
      c.rect(hx + 3, hy - 5, 8, 2, r[2]); c.rect(hx + 4, hy - 6, 5, 1, r[3]); c.rect(hx + 1, hy - 1, 12, 1, P.amber[3]);
      c.px(hx + 6, hy - 3, P.amber[4]); c.px(hx + 9, hy - 4, P.amber[3]);
      break;
    case 'bun':
      c.rect(hx + 4, hy - 4, 6, 4, h2); c.rect(hx + 5, hy - 5, 4, 1, h3); c.rect(hx + 8, hy - 3, 2, 3, h1);
      if (l.scarf) c.rect(hx + 4, hy - 1, 6, 1, l.scarf[2]);
      break;
    case 'beanie':
      c.rect(hx + 1, hy - 3, 12, 4, r[2]); c.rect(hx + 3, hy - 4, 8, 1, r[3]); c.rect(hx, hy + 1, 14, 2, r[1]);
      c.rect(hx + 6, hy - 6, 3, 2, P.white);
      break;
    case 'straw':
      c.rect(hx + 2, hy - 4, 10, 4, r[3]); c.rect(hx - 3, hy + 1, 20, 2, r[2]); c.rect(hx - 1, hy, 16, 1, r[3]); c.rect(hx + 2, hy - 1, 10, 1, P.red[2]); c.rect(hx + 3, hy - 4, 4, 1, r[4]);
      break;
    case 'flower':
      c.rect(hx + 10, hy - 2, 4, 4, r[2]); c.rect(hx + 9, hy - 1, 6, 2, r[3]); c.rect(hx + 11, hy - 1, 2, 2, P.pink[1]);
      break;
    default: break;
  }
  return c.outline();
}

/** Sit a sprite drawn for a 32px frame on the shared foot line. */
function lower(src: Canvas): Canvas {
  const c = new Canvas(CHAR_W, CHAR_H);
  c.blit(src, 0, 2);
  return c;
}

/** The vault sentry, a stocky CYBERMINE service robot. */
export function drawBolt(dir: Dir, step: number): Canvas {
  const c = new Canvas(CHAR_W, CHAR_H), r = P.stone, b = step % 2;
  c.rect(6, 27, 4, 3, r[1]); c.rect(14, 27, 4, 3, r[1]);
  c.rect(4, 16 + b, 16, 11 - b, r[2]); c.rect(4, 16 + b, 3, 11 - b, r[3]); c.rect(17, 16 + b, 3, 11 - b, r[1]);
  c.rect(2, 18 + b, 2, 6, r[1]); c.rect(20, 18 + b, 2, 6, r[0]);
  c.rect(5, 6 + b, 14, 9, r[3]); c.rect(5, 6 + b, 14, 1, r[4]); c.rect(17, 7 + b, 2, 8, r[2]);
  c.rect(8, 15 + b, 8, 1, r[0]);
  if (dir === 'down') {
    c.rect(7, 9 + b, 10, 4, INK); c.rect(8, 10 + b, 2, 2, P.crystal[3]); c.rect(14, 10 + b, 2, 2, P.crystal[3]);
    c.rect(9, 19 + b, 6, 4, P.night[1]); c.rect(10, 20 + b, b ? 4 : 2, 2, P.amber[3]);
  } else if (dir === 'side') { c.rect(12, 9 + b, 8, 4, INK); c.rect(16, 10 + b, 2, 2, P.crystal[3]); }
  c.rect(11, 3 + b, 2, 3, r[1]); c.rect(10, 1 + b, 4, 2, b ? P.breach[3] : P.breach[2]);
  return lower(c.outline());
}

/** Byte, the campus cat. Drawn facing right for the side view. */
export function drawByte(dir: Dir, step: number): Canvas {
  const c = new Canvas(CHAR_W, CHAR_H), r = P.night, s = step % 2;
  if (dir === 'side') {
    c.rect(6, 22, 11, 5, r[2]); c.rect(6, 22, 11, 1, r[3]);
    c.rect(6 + s, 27, 2, 3, r[2]); c.rect(9 - s, 27, 2, 3, r[1]); c.rect(13 + s, 27, 2, 3, r[2]); c.rect(16 - s, 27, 2, 3, r[1]);
    c.rect(4, 18 - s, 2, 5 + s, r[2]); c.rect(3, 16 - s, 2, 3, r[3]);
    c.rect(14, 17, 7, 7, r[2]); c.rect(14, 15, 2, 2, r[2]); c.rect(19, 15, 2, 2, r[2]);
    c.rect(18, 19, 2, 2, P.crystal[3]); c.px(21, 22, P.pink[2]);
  } else {
    c.rect(8, 21, 8, 7, r[2]); c.rect(8, 28, 3, 2 - s, r[1]); c.rect(13, 28 + s, 3, 2 - s, r[1]);
    c.rect(7, 14, 10, 8, r[2]); c.rect(7, 12, 3, 2, r[2]); c.rect(14, 12, 3, 2, r[2]); c.rect(8, 14, 5, 1, r[3]);
    if (dir === 'down') { c.rect(8, 17, 2, 2, P.crystal[3]); c.rect(14, 17, 2, 2, P.crystal[3]); c.rect(11, 19, 2, 1, P.pink[2]); c.rect(10, 22, 4, 1, P.amber[2]); }
    else c.rect(11, 18 - s, 2, 8, r[3]);
  }
  return lower(c.outline());
}

/** A close-up for the dialogue box: the head and shoulders at double size on a coloured card. */
export function drawPortrait(src: Canvas, back: Ramp, top = 0): Canvas {
  const S = 56, c = new Canvas(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const ray = Math.floor((Math.atan2(y - 60, x - 28) * 16) / Math.PI) & 1;
    c.px(x, y, ray ? back[3] : back[2]);
  }
  for (let y = 0; y < 26; y++) for (let x = 0; x < src.w; x++) {
    const i = ((y + top) * src.w + x) * 4;
    if (y + top >= src.h || !src.d[i + 3]) continue;
    const hex = '#' + [0, 1, 2].map((k) => src.d[i + k]!.toString(16).padStart(2, '0')).join('');
    c.rect(4 + x * 2, 6 + y * 2, 2, 2, hex);
  }
  return c;
}
