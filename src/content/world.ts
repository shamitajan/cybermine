/**
 * Hand-authored layout of CYBERMINE Island. Pure data, no engine imports:
 * the art generator paints the ground from it and the game places actors from it.
 * All coordinates are world pixels. For anything standing up, (x, y) is the
 * centre of its base, which is also its depth-sort line.
 */
export const WORLD_W = 1280;
export const WORLD_H = 960;
/** Collision grid cell size in pixels. */
export const CELL = 8;

export type RoomId = 'inbox' | 'cipher' | 'web' | 'network' | 'evidence' | 'vault';
export type BuildingId = 'hq' | RoomId;
export type BiomeId = 'plaza' | 'meadow' | 'cipherwood' | 'silkmarsh' | 'relay' | 'amber' | 'crag' | 'shore';

export interface BuildingPlacement {
  id: BuildingId;
  x: number;
  y: number;
  /** Solid footprint, measured up from the base line. */
  solidW: number;
  solidH: number;
}

export const BUILDINGS: BuildingPlacement[] = [
  { id: 'hq', x: 640, y: 436, solidW: 172, solidH: 56 },
  { id: 'inbox', x: 300, y: 520, solidW: 116, solidH: 42 },
  { id: 'cipher', x: 262, y: 262, solidW: 72, solidH: 38 },
  { id: 'web', x: 400, y: 772, solidW: 118, solidH: 44 },
  { id: 'network', x: 1016, y: 284, solidW: 112, solidH: 42 },
  { id: 'evidence', x: 1010, y: 584, solidW: 120, solidH: 44 },
  { id: 'vault', x: 640, y: 206, solidW: 112, solidH: 44 },
];

export type Point = readonly [number, number];

export const PATHS: { width: number; points: Point[] }[] = [
  { width: 15, points: [[752, 872], [752, 800], [716, 720], [660, 650], [640, 560]] },
  { width: 13, points: [[640, 540], [520, 548], [400, 556], [300, 546], [300, 526]] },
  { width: 12, points: [[380, 556], [390, 480], [360, 400], [292, 340], [262, 290], [262, 268]] },
  { width: 13, points: [[640, 540], [760, 560], [880, 620], [1010, 612], [1010, 590]] },
  { width: 12, points: [[930, 618], [900, 520], [920, 420], [980, 340], [1016, 312], [1016, 290]] },
  { width: 12, points: [[668, 660], [560, 720], [480, 800], [400, 800], [400, 778]] },
  { width: 12, points: [[716, 500], [776, 440], [768, 340], [700, 268], [640, 240], [640, 212]] },
];

export const PLAZA = { x: 640, y: 516, rx: 118, ry: 70 };
export const STREAM: { width: number; points: Point[] } = {
  width: 11,
  points: [[500, 290], [440, 330], [380, 352], [310, 372], [230, 366], [150, 390], [60, 400]],
};
export const POND = { x: 512, y: 282, rx: 44, ry: 26 };
/** Bridge deck carrying the cipher path over the stream. */
export const BRIDGE = { x: 332, y: 368, w: 30, h: 50 };
/** Wooden dock on the south shore, where the player lands. */
export const DOCK = { x: 752, y: 856, w: 34, h: 84 };
export const MOUNTAIN = { x: 640, y: 96, rx: 236, ry: 74 };

export const BIOMES: { id: BiomeId; x: number; y: number }[] = [
  { id: 'plaza', x: 640, y: 500 },
  { id: 'meadow', x: 330, y: 520 },
  { id: 'cipherwood', x: 250, y: 220 },
  { id: 'silkmarsh', x: 390, y: 780 },
  { id: 'relay', x: 1030, y: 250 },
  { id: 'amber', x: 1010, y: 590 },
  { id: 'crag', x: 640, y: 200 },
  { id: 'shore', x: 760, y: 800 },
];

export const AREA_NAMES: Record<BiomeId, string> = {
  plaza: 'CYBERMINE Headquarters',
  meadow: 'Postbell Meadow',
  cipherwood: 'Cipherwood',
  silkmarsh: 'Silkmarsh',
  relay: 'Relay Point',
  amber: 'Amber Archive Grove',
  crag: 'Vault Crag',
  shore: 'Landing Shore',
};

export type NpcId =
  | 'chief' | 'pip' | 'quill' | 'silka' | 'patch' | 'wren' | 'bolt' | 'juno' | 'fen' | 'dot' | 'byte';

export interface NpcPlacement {
  id: NpcId;
  x: number;
  y: number;
  facing: 'down' | 'up' | 'left' | 'right';
  /** Radius of idle wandering, in pixels. */
  wander?: number;
}

export const NPCS: NpcPlacement[] = [
  { id: 'chief', x: 690, y: 474, facing: 'down' },
  { id: 'pip', x: 350, y: 540, facing: 'left' },
  { id: 'quill', x: 306, y: 286, facing: 'down' },
  { id: 'silka', x: 458, y: 792, facing: 'left' },
  { id: 'patch', x: 968, y: 306, facing: 'right' },
  { id: 'wren', x: 1062, y: 610, facing: 'left' },
  { id: 'bolt', x: 684, y: 232, facing: 'down' },
  { id: 'juno', x: 786, y: 822, facing: 'left' },
  { id: 'fen', x: 520, y: 580, facing: 'down', wander: 26 },
  { id: 'dot', x: 726, y: 590, facing: 'down', wander: 40 },
  { id: 'byte', x: 590, y: 640, facing: 'right', wander: 30 },
];

export type ObjectId =
  | 'crystal' | 'sign-shore' | 'sign-west' | 'sign-east' | 'sign-north'
  | 'terminal-plaza' | 'terminal-relay' | 'terminal-amber'
  | 'mailbox' | 'runestone' | 'loom' | 'boat';

export interface ObjectPlacement {
  id: ObjectId;
  sprite: string;
  x: number;
  y: number;
  solidW: number;
  solidH: number;
}

export const OBJECTS: ObjectPlacement[] = [
  { id: 'crystal', sprite: 'crystal-0', x: 640, y: 532, solidW: 44, solidH: 18 },
  { id: 'sign-shore', sprite: 'sign', x: 724, y: 808, solidW: 14, solidH: 6 },
  { id: 'sign-west', sprite: 'sign', x: 412, y: 536, solidW: 14, solidH: 6 },
  { id: 'sign-east', sprite: 'sign', x: 906, y: 592, solidW: 14, solidH: 6 },
  { id: 'sign-north', sprite: 'sign', x: 748, y: 312, solidW: 14, solidH: 6 },
  { id: 'terminal-plaza', sprite: 'terminal-0', x: 732, y: 532, solidW: 18, solidH: 8 },
  { id: 'terminal-relay', sprite: 'terminal-0', x: 1088, y: 316, solidW: 18, solidH: 8 },
  { id: 'terminal-amber', sprite: 'terminal-0', x: 956, y: 646, solidW: 18, solidH: 8 },
  { id: 'mailbox', sprite: 'mailbox', x: 236, y: 546, solidW: 14, solidH: 7 },
  { id: 'runestone', sprite: 'runestone', x: 208, y: 300, solidW: 20, solidH: 8 },
  { id: 'loom', sprite: 'loom', x: 330, y: 802, solidW: 26, solidH: 8 },
  { id: 'boat', sprite: 'boat', x: 796, y: 916, solidW: 0, solidH: 0 },
];

/** Purely decorative pieces placed by hand. */
export const DECOR: { sprite: string; x: number; y: number; solidW: number; solidH: number }[] = [
  { sprite: 'case-sign', x: 266, y: 550, solidW: 30, solidH: 5 },
  { sprite: 'lamp', x: 548, y: 500, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 732, y: 482, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 560, y: 572, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 704, y: 586, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 724, y: 860, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 448, y: 536, solidW: 6, solidH: 5 },
  { sprite: 'lamp', x: 846, y: 584, solidW: 6, solidH: 5 },
  { sprite: 'bench', x: 594, y: 592, solidW: 26, solidH: 7 },
  { sprite: 'bench', x: 686, y: 612, solidW: 26, solidH: 7 },
  { sprite: 'crates', x: 792, y: 856, solidW: 26, solidH: 10 },
  { sprite: 'crates', x: 1084, y: 588, solidW: 26, solidH: 10 },
  { sprite: 'cart', x: 562, y: 236, solidW: 28, solidH: 9 },
  { sprite: 'cluster', x: 540, y: 220, solidW: 18, solidH: 7 },
  { sprite: 'cluster', x: 744, y: 226, solidW: 18, solidH: 7 },
  { sprite: 'cluster', x: 596, y: 254, solidW: 18, solidH: 7 },
  { sprite: 'spool', x: 944, y: 282, solidW: 20, solidH: 9 },
  { sprite: 'lantern', x: 346, y: 788, solidW: 5, solidH: 4 },
  { sprite: 'lantern', x: 480, y: 776, solidW: 5, solidH: 4 },
  { sprite: 'lantern', x: 446, y: 822, solidW: 5, solidH: 4 },
];

export const PLAYER_START = { x: 752, y: 896, facing: 'up' as const };

/** The door of each building sits on its base line. */
export function doorOf(id: BuildingId): { x: number; y: number } {
  const b = BUILDINGS.find((e) => e.id === id)!;
  return { x: b.x, y: b.y };
}

export function biomeAt(x: number, y: number): BiomeId {
  let best: BiomeId = 'plaza';
  let bestD = Infinity;
  for (const b of BIOMES) {
    const d = (b.x - x) ** 2 + (b.y - y) ** 2;
    if (d < bestD) { bestD = d; best = b.id; }
  }
  return best;
}
