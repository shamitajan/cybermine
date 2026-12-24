import type { ComponentType } from 'react';
import type { RoomId } from '../../content/world.ts';
import { useGame } from '../hooks.ts';
import { CipherPanel } from './CipherPanels.tsx';
import { EvidencePanel } from './EvidencePanels.tsx';
import { InboxPanel } from './InboxPanels.tsx';
import { NetworkPanel } from './NetworkPanels.tsx';
import { VaultPanel } from './VaultPanels.tsx';
import { WebPanel } from './WebPanels.tsx';

/** The screens each case brings with it. Adding a case means adding a line here. */
const PANELS: Partial<Record<RoomId, ComponentType<{ panel: string }>>> = { inbox: InboxPanel, cipher: CipherPanel, web: WebPanel, network: NetworkPanel, evidence: EvidencePanel, vault: VaultPanel };

export function CasePanel({ panel }: { panel: string }) {
  const place = useGame((s) => s.place), Panel = place === 'island' ? undefined : PANELS[place];
  return Panel ? <div className="veil bench-veil"><Panel panel={panel} /></div> : null;
}
