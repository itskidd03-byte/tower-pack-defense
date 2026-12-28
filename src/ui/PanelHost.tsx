import { useUiStore } from '../game/stores';
import { ArmyPanel, ShopPanel } from './Panels';
import { RelicPanel } from './RelicPanel';
import { SkillTreePanel } from './SkillTreePanel';
import { GraveyardPanel } from './GraveyardPanel';
import { LedgerPanel, SettingsPanel } from './InfoPanels';

export function PanelHost() {
  const panel = useUiStore((s) => s.panel);
  if (!panel) return null;
  switch (panel) {
    case 'shop': return <ShopPanel />;
    case 'army': return <ArmyPanel />;
    case 'relics': return <RelicPanel />;
    case 'skills': return <SkillTreePanel />;
    case 'graveyard': return <GraveyardPanel />;
    case 'ledger': return <LedgerPanel />;
    case 'settings': return <SettingsPanel />;
    default: return null;
  }
}
