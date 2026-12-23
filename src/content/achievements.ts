import type { Results } from '../core/score.ts';
import type { Flags } from '../core/progression.ts';
import { AREA_NAMES, NPCS, OBJECTS } from './world.ts';

export interface Progress { flags: Flags; areas: ReadonlySet<string>; results: Results }
export interface Achievement { id: string; name: string; how: string; earned: (p: Progress) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'duty', name: 'Reporting for duty', how: 'Take the briefing from Chief Brandt.', earned: (p) => p.flags.has('briefed') },
  { id: 'cartographer', name: 'Cartographer', how: 'Set foot in all eight areas of the island.', earned: (p) => Object.keys(AREA_NAMES).every((a) => p.areas.has(a)) },
  { id: 'listener', name: 'Good listener', how: 'Speak to everyone who lives here.', earned: (p) => NPCS.every((n) => p.flags.has(`met:${n.id}`)) },
  { id: 'curious', name: 'Leave no stone', how: 'Examine every sign, terminal and curiosity.', earned: (p) => OBJECTS.every((o) => p.flags.has(`seen:${o.id}`)) },
  { id: 'patrol', name: 'Joint patrol', how: 'Win the approval of a certain cat.', earned: (p) => p.flags.has('met:byte') },
  { id: 'taunted', name: 'Not amused', how: 'Read all three of CAVE-IN\u2019s taunts.', earned: (p) => ['plaza', 'relay', 'amber'].every((t) => p.flags.has(`seen:terminal-${t}`)) },
];
