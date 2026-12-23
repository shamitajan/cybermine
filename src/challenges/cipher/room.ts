import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 320, h: 232,
  floor: { x: 18, y: 82, w: 284, h: 134 },
  door: { x: 160, y: 214 },
  helper: { id: 'quill', x: 220, y: 144, facing: 'left' },
  objects: [
    { id: 'wheel', sprite: 'bigwheel-0', x: 160, y: 100, solidW: 58, solidH: 12, verb: 'Study', label: 'the cipher wheel', top: 70, reach: 40 },
    { id: 'bench', sprite: 'workbench', x: 160, y: 156, solidW: 60, solidH: 16, verb: 'Work at', label: 'the bench', top: 34, reach: 34 },
    { id: 'bookcase', sprite: 'bookcase', x: 52, y: 96, solidW: 42, solidH: 12, verb: 'Search', label: 'the bookcase', top: 58, reach: 28 },
    { id: 'bust', sprite: 'bust', x: 100, y: 98, solidW: 18, solidH: 8, verb: 'Examine', label: 'the bust', top: 44, reach: 24 },
    { id: 'chart', sprite: 'starchart', x: 222, y: 86, solidW: 0, solidH: 0, lift: 18, verb: 'Examine', label: 'the star chart', top: 58, reach: 27 },
    { id: 'clock', sprite: 'tallclock', x: 274, y: 98, solidW: 22, solidH: 10, verb: 'Examine', label: 'the tall clock', top: 62, reach: 25 },
    { id: 'telescope', sprite: 'telescope', x: 270, y: 178, solidW: 22, solidH: 9, verb: 'Look through', label: 'the telescope', top: 42, reach: 30 },
    { id: 'chest', sprite: 'keychest', x: 56, y: 176, solidW: 32, solidH: 13, verb: 'Open', label: 'the locked chest', top: 28, reach: 32 },
    { id: 'candle-a', sprite: 'candles-0', x: 28, y: 128, solidW: 8, solidH: 5 },
    { id: 'candle-b', sprite: 'candles-0', x: 292, y: 132, solidW: 8, solidH: 5 },
  ],
  falling: { sprite: 'spark', x: 160, spread: 110, from: 60, to: 150, every: 900 },
  glows: [
    { x: 160, y: 58, tint: 0xa884dc, scale: 1.5, alpha: 0.34 },
    { x: 28, y: 100, tint: 0xffd35c, scale: 1, alpha: 0.45 },
    { x: 292, y: 104, tint: 0xffd35c, scale: 1, alpha: 0.45 },
  ],
};
