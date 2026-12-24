/** Every case that can be played. Adding one means adding a folder and a line here. */
import type { RoomId } from '../content/world.ts';
import { cipher } from './cipher/index.ts';
import { evidence } from './evidence/index.ts';
import { inbox } from './inbox/index.ts';
import { network } from './network/index.ts';
import { vault } from './vault/index.ts';
import { web } from './web/index.ts';
import type { Challenge } from './types.ts';

export const CHALLENGES: Partial<Record<RoomId, Challenge>> = { inbox, cipher, web, network, evidence, vault };
