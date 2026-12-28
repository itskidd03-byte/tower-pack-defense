import { useMemo, useState, type CSSProperties } from 'react';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower } from '../game/derived';
import { PACK_META, RARITY_META, type PackType, type TroopDef } from '../game/types';
import { game } from '../game/engine/instance';
import { Icon, roleIcon } from './Icon';
import { PackArt } from './PackArt';
import { TroopPreview } from './TroopPreview';

export function ShopPanel() {
  const hud = useRunStore();
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const [buyingPack, setBuyingPack] = useState<PackType | null>(null);

  const buyPack = (type: PackType): void => {
    setBuyingPack(type);
    game.buyPack(type);
    setTimeout(() => setBuyingPack(null), 300);
  };

  const affordable = (type: PackType): boolean => {
    const cost = type === 'relic' ? power.packCosts.relic : power.packCosts[type as PackType];
    return hud.gold >= cost;
  };

  return (
    <div className="shop-panel-content">
      <div className="shop-header">
        <h3>Guild Market</h3>
        <span className="gold-display"><Icon name="coins" size={16} /> {hud.gold} Gold</span>
      </div>
      <div className="pack-grid">
        {(['basic', 'advanced', 'magic', 'elite', 'relic'] as PackType[]).map((type) => {
          const pm = PACK_META[type];
          const cost = type === 'relic' ? power.packCosts.relic : power.packCosts[type];
          const unlocked = type === 'relic' || power.unlockedPacks.includes(type);
          const canBuy = unlocked && affordable(type);
          return (
            <div key={type} className={`pack-card ${!unlocked ? 'locked' : ''} ${buyingPack === type ? 'buying' : ''}`}>
              <PackArt type={type} width={80} iconSize={32} />
              <div className="pack-info">
                <b>{pm.label}</b>
                <span className="pack-cost"><Icon name="coins" size={12} /> {cost}</span>
                {!unlocked && <em className="lock-hint">Locked</em>}
              </div>
              <button
                type="button"
                className="btn buy-btn"
                disabled={!canBuy}
                onClick={() => buyPack(type)}
              >
                {buyingPack === type ? 'Buying...' : 'Buy'}
              </button>
            </div>
          );
        })}
      </div>
      {hud.deals.length > 0 && (
        <div className="deals-section">
          <h4>Deals</h4>
          <div className="deals-grid">
            {hud.deals.map((deal, i) => (
              <div key={i} className={`deal-card ${deal.sold ? 'sold' : ''}`}>
                <PackArt type={deal.packType as PackType} width={48} iconSize={20} />
                <div className="deal-info">
                  <span className="deal-discount">-{Math.round(deal.discount * 100)}%</span>
                  <span className="deal-price"><Icon name="coins" size={12} /> {Math.round((deal.packType === 'relic' ? power.packCosts.relic : power.packCosts[deal.packType as PackType]) * (1 - deal.discount))}</span>
                </div>
                <button
                  type="button"
                  className="btn sm"
                  disabled={deal.sold}
                  onClick={() => game.buyDeal(i)}
                >
                  {deal.sold ? 'Sold' : 'Claim'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ArmyPanel() {
  const meta = useMetaStore();
  const hud = useRunStore();
  const [selectedTroop, setSelectedTroop] = useState<TroopDef | null>(null);

  const army = useMemo(() => {
    return meta.ownedTroops.map((id) => {
      // Find troop def from collection
      return null; // placeholder
    }).filter(Boolean);
  }, [meta.ownedTroops]);

  return (
    <div className="army-panel-content">
      <div className="army-header">
        <h3>Army & Collection</h3>
        <span className="army-count">{hud.armyCount}/{hud.armyCap} deployed</span>
      </div>
      <div className="troop-collection">
        {meta.ownedTroops.length === 0 ? (
          <div className="empty-note">No troops yet. Open packs to recruit soldiers.</div>
        ) : (
          <div className="troop-grid">
            {meta.ownedTroops.map((troopId, i) => (
              <div key={i} className="troop-card" onClick={() => {}}>
                <span className="troop-icon"><Icon name="users" size={20} /></span>
                <span className="troop-name">{troopId}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {selectedTroop && (
        <div className="troop-detail">
          <TroopPreview def={selectedTroop} />
        </div>
      )}
    </div>
  );
}
