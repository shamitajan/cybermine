import type { RoomLayout } from '../types.ts';

export const layout: RoomLayout = {
  w: 368, h: 236,
  floor: { x: 16, y: 86, w: 336, h: 134 },
  door: { x: 184, y: 218 },
  helper: { id: 'patch', x: 184, y: 152, facing: 'left' },
  objects: [
    { id: 'names', sprite: 'namefile', x: 40, y: 104, solidW: 38, solidH: 14, verb: 'Search', label: 'the name log', top: 48, reach: 30 },
    { id: 'clock', sprite: 'masterclock', x: 86, y: 102, solidW: 24, solidH: 10, verb: 'Inspect', label: 'the master clock', top: 58, reach: 28 },
    { id: 'dish', sprite: 'dishrack-0', x: 128, y: 102, solidW: 32, solidH: 12, verb: 'Inspect', label: 'the dish controller', top: 54, reach: 27 },
    { id: 'scope', sprite: 'scopedesk-0', x: 190, y: 104, solidW: 72, solidH: 16, verb: 'Use', label: 'the traffic scope', top: 58, reach: 32 },
    { id: 'card', sprite: 'portcard', x: 250, y: 92, solidW: 0, solidH: 0, lift: 20, verb: 'Read', label: 'Patch\u2019s card', top: 48, reach: 30 },
    { id: 'leases', sprite: 'leaseboard', x: 292, y: 92, solidW: 0, solidH: 0, lift: 18, verb: 'Read', label: 'the lease board', top: 50, reach: 30 },
    { id: 'urn', sprite: 'teaurn', x: 334, y: 104, solidW: 32, solidH: 14, verb: 'Inspect', label: 'the tea urn', top: 44, reach: 29 },
    { id: 'box', sprite: 'callbox-0', x: 92, y: 166, solidW: 58, solidH: 16, verb: 'Use', label: 'the call box', top: 48, reach: 32 },
    { id: 'printer', sprite: 'ticketprinter', x: 252, y: 166, solidW: 38, solidH: 14, verb: 'Inspect', label: 'the ticket printer', top: 34, reach: 30 },
    { id: 'mast', sprite: 'mastbox-0', x: 318, y: 166, solidW: 34, solidH: 14, verb: 'Inspect', label: 'the weather mast', top: 54, reach: 30 },
    { id: 'coil-a', sprite: 'cablecoil', x: 38, y: 204, solidW: 28, solidH: 9 },
    { id: 'coil-b', sprite: 'crates', x: 332, y: 208, solidW: 34, solidH: 12 },
  ],
  glows: [
    { x: 190, y: 62, tint: 0x8af0d0, scale: 1.7, alpha: 0.34 },
    { x: 92, y: 130, tint: 0xffd35c, scale: 1, alpha: 0.26 },
    { x: 128, y: 66, tint: 0x72b1e8, scale: 0.9, alpha: 0.24 },
    { x: 318, y: 128, tint: 0x72b1e8, scale: 0.9, alpha: 0.26 },
  ],
};
