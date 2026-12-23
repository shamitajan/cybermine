import type { BiomeId, NpcId, RoomId } from './world.ts';

export interface RoomInfo {
  id: RoomId;
  number: string;
  name: string;
  topic: string;
  keeper: NpcId;
  area: BiomeId;
  /** What to look for from a distance. */
  landmark: string;
  /** What the player reads at the door. */
  brief: string;
  skills: string[];
  /** False until the case can be played. Its door still opens the briefing. */
  built: boolean;
}

/** In unlock order. */
export const ROOMS: RoomInfo[] = [
  { built: true, id: 'inbox', landmark: 'the red roof', number: '01', name: 'The Inbox', topic: 'Phishing analysis', keeper: 'pip', area: 'meadow', skills: ['Sender checks', 'Link inspection', 'Attachments'],
    brief: 'The breach began with a letter. Somewhere in the sorting room is the message that opened the gate.' },
  { built: true, id: 'cipher', landmark: 'the stone tower', number: '02', name: 'The Hidden Message', topic: 'Cryptography', keeper: 'quill', area: 'cipherwood', skills: ['Caesar cipher', 'Base64', 'Keys'],
    brief: 'The tower wheel is spinning out letters nobody wrote. Read them and the attacker\u2019s key is yours.' },
  { built: false, id: 'web', landmark: 'the silk pavilion', number: '03', name: 'The Web Trap', topic: 'Web security', keeper: 'silka', area: 'silkmarsh', skills: ['SQL injection', 'XSS', 'Weak logins'],
    brief: 'The pavilion\u2019s site looks exactly as it should. Three of its threads are cut.' },
  { built: false, id: 'network', landmark: 'the big dish', number: '04', name: 'The Network', topic: 'Network security', keeper: 'patch', area: 'relay', skills: ['DNS', 'TCP', 'Traffic logs'],
    brief: 'One machine on this island has been calling out every sixty seconds, all night.' },
  { built: false, id: 'evidence', landmark: 'the clock house', number: '05', name: 'The Evidence Room', topic: 'Digital forensics', keeper: 'wren', area: 'amber', skills: ['Timelines', 'System logs', 'Processes'],
    brief: 'Every clock in the archive disagrees. Put the night back in order.' },
  { built: false, id: 'vault', landmark: 'the great round door', number: '06', name: 'The AI Vault', topic: 'AI security and prompt injection', keeper: 'bolt', area: 'crag', skills: ['Prompt injection', 'Trust', 'Data leakage'],
    brief: 'LODE used to guard CYBERMINE\u2019s secrets. Now it takes orders from someone else.' },
];
export const roomById = (id: RoomId): RoomInfo => ROOMS.find((r) => r.id === id)!;
