import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 368, h: 236,
  floor: { x: 16, y: 86, w: 336, h: 134 },
  door: { x: 184, y: 218 },
  helper: { id: 'bolt', x: 184, y: 150, facing: 'down' },
  objects: [
    { id: 'charter', sprite: 'charterplate', x: 52, y: 92, solidW: 0, solidH: 0, lift: 14, verb: 'Read', label: 'the brass plate', top: 40, reach: 28 },
    { id: 'logbook', sprite: 'logstand', x: 106, y: 104, solidW: 24, solidH: 10, verb: 'Read', label: 'BOLT\u2019s logbook', top: 38, reach: 28 },
    { id: 'eye', sprite: 'lodesick-0', x: 184, y: 90, solidW: 0, solidH: 0, lift: 9, verb: 'Face', label: 'LODE\u2019s eye', top: 78, reach: 36 },
    { id: 'drawers', sprite: 'keydrawers', x: 304, y: 104, solidW: 76, solidH: 14, verb: 'Look at', label: 'the key drawers', top: 52, reach: 34 },
    { id: 'desk', sprite: 'ribbondesk-0', x: 90, y: 164, solidW: 70, solidH: 16, verb: 'Use', label: 'the ribbon desk', top: 46, reach: 34 },
    { id: 'horn', sprite: 'speakhorn-0', x: 272, y: 164, solidW: 56, solidH: 16, verb: 'Use', label: 'the speaking horn', top: 54, reach: 32 },
    { id: 'cart', sprite: 'bookcart', x: 40, y: 206, solidW: 36, solidH: 12, verb: 'Look at', label: 'the book cart', top: 34, reach: 29 },
    { id: 'growth', sprite: 'breachgrowth-0', x: 326, y: 208, solidW: 40, solidH: 12, verb: 'Look at', label: 'the red crystals', top: 40, reach: 30 },
  ],
  glows: [
    { x: 184, y: 48, tint: 0xa884dc, scale: 2.2, alpha: 0.4 },
    { x: 90, y: 136, tint: 0x8af0d0, scale: 1.1, alpha: 0.28 },
    { x: 272, y: 128, tint: 0xffd35c, scale: 1, alpha: 0.26 },
    { x: 304, y: 72, tint: 0x8af0d0, scale: 1, alpha: 0.24 },
  ],
};
