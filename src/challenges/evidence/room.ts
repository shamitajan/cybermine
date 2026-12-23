import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 368, h: 236,
  floor: { x: 16, y: 86, w: 336, h: 134 },
  door: { x: 184, y: 218 },
  helper: { id: 'wren', x: 184, y: 150, facing: 'left' },
  objects: [
    { id: 'shelves', sprite: 'boxshelf', x: 46, y: 104, solidW: 50, solidH: 14, verb: 'Look at', label: 'the evidence shelves', top: 58, reach: 30 },
    { id: 'notebook', sprite: 'notestand', x: 98, y: 104, solidW: 24, solidH: 10, verb: 'Read', label: 'Wren\u2019s notebook', top: 38, reach: 28 },
    { id: 'board', sprite: 'storyboard', x: 276, y: 92, solidW: 0, solidH: 0, lift: 10, verb: 'Use', label: 'the story board', top: 62, reach: 34 },
    { id: 'page', sprite: 'pagecase', x: 336, y: 106, solidW: 26, solidH: 12, verb: 'Read', label: 'the strange page', top: 42, reach: 28 },
    { id: 'bench', sprite: 'clockbench-0', x: 90, y: 164, solidW: 70, solidH: 16, verb: 'Use', label: 'the clock bench', top: 46, reach: 34 },
    { id: 'cabinet', sprite: 'memcase-0', x: 266, y: 164, solidW: 56, solidH: 16, verb: 'Use', label: 'the memory cabinet', top: 54, reach: 32 },
    { id: 'urn', sprite: 'urntrolley-0', x: 322, y: 166, solidW: 30, solidH: 14, verb: 'Look at', label: 'the tea urn', top: 48, reach: 28 },
    { id: 'cart', sprite: 'bookcart', x: 40, y: 206, solidW: 36, solidH: 12, verb: 'Look at', label: 'the book cart', top: 34, reach: 29 },
    { id: 'boxes', sprite: 'paperstack', x: 330, y: 208, solidW: 34, solidH: 12 },
  ],
  falling: { sprite: 'amberleaf', x: 184, spread: 150, from: 88, to: 204, every: 1500 },
  glows: [
    { x: 184, y: 56, tint: 0xffd35c, scale: 1.7, alpha: 0.34 },
    { x: 90, y: 136, tint: 0xf5a932, scale: 1.1, alpha: 0.3 },
    { x: 266, y: 132, tint: 0x8af0d0, scale: 1, alpha: 0.28 },
    { x: 336, y: 76, tint: 0xff7d92, scale: 0.8, alpha: 0.26 },
  ],
};
