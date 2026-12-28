import { useMemo, useState, type CSSProperties } from 'react';
import { useMetaStore } from '../game/stores';
import { computePower, resonanceCounts } from '../game/derived';
import { RELIC_CATEGORIES, RELIC_CATEGORY_LIST, RELIC_RESONANCE_THRESHOLD, RELICS } from '../game/data/relics';
import { DUPLICATE_FOLIUM } from '../game/data/shop';
import {
  RARITY_META,
  formatBonusLine,
  type BonusKey,
  type RelicDef,
} from '../game/types';
import { game } from '../game/engine/instance';
import { Panel } from './Panel';
import { Icon } from './Icon';

type RelicFilter = 'all' | 'owned' | 'equipped' | string;

export function RelicPanel() {
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const [filter, setFilter] = useState<RelicFilter>(meta.ownedRelics.length > 0 ? 'owned' : 'all');

  const ownedSet = useMemo(() => new Set(meta.ownedRelics), [meta.ownedRelics]);
  const equippedSet = useMemo(() => new Set(meta.equippedRelics), [meta.equippedRelics]);
  const counts = useMemo(() => resonanceCounts(meta.equippedRelics), [meta.equippedRelics]);
  const relicScale = 1 + power.bonuses.relicPower;

  const equippedList = useMemo(
    () => meta.equippedRelics.map((id) => RELICS.find((r) => r.id === id)).filter((r): r is RelicDef => Boolean(r)),
    [meta.equippedRelics],
  );

  const slots = useMemo(() => {
    const arr: (RelicDef | null)[] = [...equippedList];
    while (arr.length < power.relicSlots) arr.push(null);
    return arr.slice(0, power.relicSlots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equippedList, power.relicSlots]);

  const filtered = useMemo(() => {
    const base = RELICS.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'owned') return ownedSet.has(r.id);
      if (filter === 'equipped') return equippedSet.has(r.id);
      return r.category === filter;
    });
    return [...base].sort((a, b) => {
      const ao = ownedSet.has(a.id) ? 0 : 1;
      const bo = ownedSet.has(b.id) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      const ae = equippedSet.has(a.id) ? 0 : 1;
      const be = equippedSet.has(b.id) ? 0 : 1;
      if (ae !== be) return ae - be;
      return 0;
    });
  }, [filter, ownedSet, equippedSet]);

  const slotsFull = meta.equippedRelics.length >= power.relicSlots;
  const vaultLocked = !power.relicVaultUnlocked;

  return (
    <Panel
      panel="relics"
      title="Relic Vault"
      kicker={
        vaultLocked
          ? 'Sealed until the first prestige'
          : `Relics: ${meta.ownedRelics.length}/50 · Equipped ${meta.equippedRelics.length}/${power.relicSlots}`
      }
      icon="vault"
      accent="#5fd9c5"
      headerExtra={
        <div className="purse-chip teal" title={`${meta.relicPacks} Relic Packs stored`}>
          <Icon name="package" size={15} />
          <b>{meta.relicPacks}</b>
          <span>packs stored</span>
        </div>
      }
    >
      {vaultLocked ? (
        <div className="vault-lock-banner">
          <span className="vault-lock-icon"><Icon name="lock" size={26} /></span>
          <div>
            <h3>The Relic Vault sleeps</h3>
            <p>
              Reach <b>Prestige I</b> to shatter the seal. Relic Packs will then enter the Guild Market and this vault,
              and each one grants a permanent relic with its own passive effect. Three relics of one category trigger a resonance.
            </p>
          </div>
        </div>
      ) : (
        <div className="vault-banner">
          <div className="vault-banner-art">
            <div className="vault-gem"><Icon name="gem" size={28} /></div>
            <div>
              <div className="section-kicker">Relic Packs</div>
              <h3>{meta.relicPacks} awaiting the seal</h3>
              <p>Relic Packs are never tossed on the field. Buy them in the Market or from deals; they are stored here and opened from this vault.</p>
            </div>
          </div>
          <button
            type="button"
            className="btn teal"
            disabled={meta.relicPacks <= 0}
            onClick={() => game.openRelicPack()}
            title={meta.relicPacks <= 0 ? 'Buy Relic Packs in the Guild Market' : 'Open a Relic Pack'}
          >
            <Icon name="package" size={15} /> Open Relic Pack {meta.relicPacks > 0 ? `· ${meta.relicPacks}` : ''}
          </button>
        </div>
      )}

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Your build</div>
            <h3>Equipped Relics</h3>
          </div>
          <div className="vault-stats">
            <span title="Relic effects are multiplied by this">Relic power <b>+{Math.round(power.bonuses.relicPower * 100)}%</b></span>
            <span title="Chance for rarer relics">Relic luck <b>+{Math.round(power.bonuses.relicDropBonus * 100)}%</b></span>
          </div>
        </div>
        <div className="relic-slots">
          {slots.map((relic, i) => {
            if (!relic) {
              return (
                <button
                  type="button"
                  key={`empty-${i}`}
                  className="relic-slot empty"
                  onClick={() => { setFilter('owned'); }}
                  title="Empty relic slot. Equip a relic from your collection."
                >
                  <span className="slot-plus"><Icon name="plus" size={18} /></span>
                  <span>Empty slot</span>
                  <em>Folium upgrade “More Relic Slots” adds more</em>
                </button>
              );
            }
            const cat = RELIC_CATEGORIES[relic.category];
            const rc = RARITY_META[relic.rarity].color;
            return (
              <div key={relic.id} className="relic-slot filled" style={{ '--rc': rc, '--cat': cat.color } as CSSProperties}>
                <div className="slot-top">
                  <span className="slot-icon"><Icon name={relic.icon} size={20} /></span>
                  <div className="slot-name-wrap">
                    <b>{relic.name}</b>
                    <em>{cat.label} · {RARITY_META[relic.rarity].label}</em>
                  </div>
                </div>
                <div className="slot-effect">
                  {(Object.keys(relic.effects) as BonusKey[]).map((key) => {
                    const raw = relic.effects[key] ?? 0;
                    const value = key === 'relicPower' ? raw : raw * relicScale;
                    return <span key={key}>{formatBonusLine(key, value)}</span>;
                  })}
                </div>
                <button type="button" className="btn ghost xs" onClick={() => game.unequipRelic(relic.id)}>
                  <Icon name="x" size={12} /> Unequip
                </button>
              </div>
            );
          })}
        </div>

        <div className="resonance-panel">
          <div className="section-kicker">Category resonance · equip {RELIC_RESONANCE_THRESHOLD} of one kind</div>
          <div className="resonance-grid">
            {RELIC_CATEGORY_LIST.map((cat) => {
              const c = counts[cat.id] ?? 0;
              const active = c >= RELIC_RESONANCE_THRESHOLD;
              return (
                <div
                  key={cat.id}
                  className={`res-chip ${active ? 'active' : ''} ${c === 2 ? 'near' : ''}`}
                  style={{ '--cat': cat.color } as CSSProperties}
                  title={`${cat.label} resonance: ${cat.resonanceText}`}
                >
                  <span className="res-icon"><Icon name={cat.icon} size={13} /></span>
                  <span className="res-label">{cat.label}</span>
                  <span className="res-count">{c}/{RELIC_RESONANCE_THRESHOLD}</span>
                </div>
              );
            })}
          </div>
          {RELIC_CATEGORY_LIST.some((cat) => (counts[cat.id] ?? 0) >= RELIC_RESONANCE_THRESHOLD) && (
            <div className="resonance-active-list">
              {RELIC_CATEGORY_LIST.filter((cat) => (counts[cat.id] ?? 0) >= RELIC_RESONANCE_THRESHOLD).map((cat) => (
                <span key={cat.id} style={{ '--cat': cat.color } as CSSProperties}>
                  <Icon name="sparkles" size={12} /> <b>{cat.label} resonance:</b> {cat.resonanceText}
                </span>
              ))}
            </div>
          )}
          <div className="section-foot">
            Duplicates convert to Folium: Common +{DUPLICATE_FOLIUM.common} · Uncommon +{DUPLICATE_FOLIUM.uncommon} · Rare +{DUPLICATE_FOLIUM.rare} · Legendary +{DUPLICATE_FOLIUM.legendary}.
            Relic slots: {power.relicSlots} (base 3 + Folium upgrades). {slotsFull && !vaultLocked ? 'All slots are full — unequip one to try another build.' : ''}
          </div>
        </div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Collection</div>
            <h3>Relic Archive</h3>
          </div>
          <span className="small-count">{meta.ownedRelics.length} of {RELICS.length} discovered</span>
        </div>
        <div className="filter-row" role="tablist" aria-label="Relic filters">
          {[
            { id: 'all', label: 'All', icon: 'archive' },
            { id: 'owned', label: `Owned ${meta.ownedRelics.length}`, icon: 'vault' },
            { id: 'equipped', label: `Equipped ${meta.equippedRelics.length}`, icon: 'vault' },
            ...RELIC_CATEGORY_LIST.map((c) => ({ id: c.id, label: c.label, icon: c.icon })),
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filter === f.id}
              className={`filter-chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              <Icon name={f.icon} size={13} /> {f.label}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="empty-note">
            {filter === 'owned' || filter === 'equipped'
              ? (vaultLocked ? 'Prestige once to open your first Relic Packs.' : 'No relics here yet. Buy Relic Packs in the Guild Market, then open them above.')
              : 'No relics match this filter yet.'}
          </div>
        ) : (
          <div className="relic-grid">
            {filtered.map((relic) => {
              const isOwned = ownedSet.has(relic.id);
              const isEquipped = equippedSet.has(relic.id);
              const cat = RELIC_CATEGORIES[relic.category];
              const rc = RARITY_META[relic.rarity].color;
              return (
                <article
                  key={relic.id}
                  className={`relic-card ${isOwned ? '' : 'locked'} ${isEquipped ? 'equipped' : ''}`}
                  style={{ '--rc': rc, '--cat': cat.color } as CSSProperties}
                >
                  <div className="relic-top">
                    <span className="relic-icon"><Icon name={isOwned ? relic.icon : 'lock'} size={20} /></span>
                    <div className="relic-name-wrap">
                      <div className="relic-name">{isOwned ? relic.name : 'Undiscovered Relic'}</div>
                      <div className="relic-sub">
                        {isOwned ? (
                          <><span style={{ color: rc }}>{'★'.repeat(RARITY_META[relic.rarity].stars)}</span> {RARITY_META[relic.rarity].label} · {cat.label}</>
                        ) : (
                          <>{cat.label} · {RARITY_META[relic.rarity].label}</>
                        )}
                      </div>
                    </div>
                    {isEquipped && <span className="equipped-tag">Equipped</span>}
                  </div>

                  {isOwned ? (
                    <>
                      <ul className="relic-effects">
                        {(Object.keys(relic.effects) as BonusKey[]).map((key) => {
                          const raw = relic.effects[key] ?? 0;
                          const value = key === 'relicPower' ? raw : raw * (isEquipped ? relicScale : 1);
                          return <li key={key}><Icon name="sparkles" size={11} /> {formatBonusLine(key, value)}</li>;
                        })}
                      </ul>
                      <p className="relic-lore">{relic.lore}</p>
                    </>
                  ) : (
                    <div className="relic-unknown">
                      <span className="relic-mystery"><Icon name="vault" size={26} /></span>
                      <p>An unopened fate. Find this relic in Relic Packs after your first Prestige.</p>
                    </div>
                  )}
                  <div className="relic-res-hint"><Icon name={cat.icon} size={11} /> 3× {cat.label}: {cat.resonanceText}</div>
                  {isOwned && (
                    <div className="relic-actions">
                      {isEquipped ? (
                        <button type="button" className="btn ghost sm" onClick={() => game.unequipRelic(relic.id)}>
                          <Icon name="x" size={13} /> Unequip
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn teal sm"
                          disabled={slotsFull}
                          onClick={() => game.equipRelic(relic.id)}
                          title={slotsFull ? 'All relic slots are full. Unequip one first.' : `Equip ${relic.name}`}
                        >
                          <Icon name="plus" size={13} /> {slotsFull ? 'Slots full' : 'Equip'}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </Panel>
  );
}
