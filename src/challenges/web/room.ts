import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 336, h: 236,
  floor: { x: 16, y: 86, w: 304, h: 134 },
  door: { x: 168, y: 218 },
  helper: { id: 'silka', x: 168, y: 146, facing: 'left' },
  objects: [
    { id: 'spider', sprite: 'greatweb-0', x: 168, y: 90, solidW: 0, solidH: 0, lift: 6, verb: 'Look at', label: 'the great web', top: 60, reach: 34 },
    { id: 'desk', sprite: 'bookdesk-0', x: 92, y: 164, solidW: 62, solidH: 18, verb: 'Use', label: 'the booking desk', top: 44, reach: 32 },
    { id: 'loom', sprite: 'mendloom-0', x: 244, y: 164, solidW: 58, solidH: 16, verb: 'Work at', label: 'the loom', top: 52, reach: 36 },
    { id: 'reel', sprite: 'threadreel', x: 50, y: 104, solidW: 40, solidH: 14, verb: 'Unwind', label: 'the thread reel', top: 46, reach: 30 },
    { id: 'book', sprite: 'patternbook', x: 116, y: 100, solidW: 24, solidH: 10, verb: 'Read', label: 'the pattern book', top: 34, reach: 30 },
    { id: 'passes', sprite: 'passrack', x: 246, y: 92, solidW: 0, solidH: 0, lift: 18, verb: 'Check', label: 'the pass rack', top: 50, reach: 30 },
    { id: 'trunk', sprite: 'costumes', x: 297, y: 106, solidW: 38, solidH: 14, verb: 'Look through', label: 'the costumes', top: 48, reach: 28 },
    { id: 'cushion-a', sprite: 'cushions-0', x: 42, y: 204, solidW: 32, solidH: 10 },
    { id: 'cushion-b', sprite: 'cushions-1', x: 294, y: 204, solidW: 32, solidH: 10 },
    { id: 'lantern-a', sprite: 'silklamp', x: 26, y: 152, solidW: 8, solidH: 5 },
    { id: 'lantern-b', sprite: 'silklamp', x: 310, y: 154, solidW: 8, solidH: 5 },
  ],
  falling: { sprite: 'petal', x: 168, spread: 240, from: 40, to: 150, every: 1100 },
  glows: [
    { x: 168, y: 56, tint: 0xf9b6c4, scale: 1.6, alpha: 0.26 },
    { x: 26, y: 118, tint: 0xffd35c, scale: 1.1, alpha: 0.45 },
    { x: 310, y: 120, tint: 0xffd35c, scale: 1.1, alpha: 0.45 },
    { x: 92, y: 132, tint: 0x8af0d0, scale: 0.9, alpha: 0.28 },
  ],
};
