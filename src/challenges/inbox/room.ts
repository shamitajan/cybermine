import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 336, h: 224,
  floor: { x: 16, y: 74, w: 304, h: 134 },
  door: { x: 168, y: 206 },
  helper: { id: 'pip', x: 224, y: 128, facing: 'left' },
  objects: [
    { id: 'terminal', sprite: 'mailstation-0', x: 168, y: 104, solidW: 62, solidH: 20, verb: 'Use', label: 'the mail terminal', top: 50, reach: 34 },
    { id: 'directory', sprite: 'cabinet', x: 44, y: 98, solidW: 36, solidH: 14, verb: 'Open', label: 'the staff directory', top: 44, reach: 28 },
    { id: 'notice', sprite: 'noticeboard', x: 268, y: 78, solidW: 0, solidH: 0, lift: 20, verb: 'Read', label: 'the notice board', top: 52, reach: 28 },
    { id: 'belt', sprite: 'conveyor-0', x: 74, y: 162, solidW: 88, solidH: 18, verb: 'Search', label: 'the sorting belt', top: 26, reach: 34 },
    { id: 'logbook', sprite: 'doorlog', x: 296, y: 116, solidW: 24, solidH: 10, verb: 'Read', label: 'the door log', top: 32, reach: 30 },
    { id: 'pile-a', sprite: 'letters-0', x: 288, y: 172, solidW: 30, solidH: 10 },
    { id: 'pile-b', sprite: 'letters-1', x: 256, y: 192, solidW: 26, solidH: 9 },
    { id: 'pile-c', sprite: 'letters-1', x: 98, y: 98, solidW: 24, solidH: 8 },
    { id: 'pile-d', sprite: 'letters-0', x: 40, y: 198, solidW: 30, solidH: 10 },
  ],
  falling: { sprite: 'letter', x: 206, spread: 16, from: 40, to: 96, every: 1500 },
  glows: [
    { x: 168, y: 66, tint: 0x8af0d0, scale: 1.3, alpha: 0.32 },
    { x: 92, y: 40, tint: 0xffd35c, scale: 1.1, alpha: 0.26 },
    { x: 228, y: 40, tint: 0xffd35c, scale: 1.1, alpha: 0.26 },
  ],
};
