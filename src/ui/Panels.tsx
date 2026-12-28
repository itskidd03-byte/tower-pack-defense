import { useMemo, useState, type CSSProperties } from 'react';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower, troopPackOdds } from '../game/derived';
import {
  ARMY_FULL_DIAMONDS,
  CARD_FOLIUM,
  PACK_DIAMONDS,
  RUN_UPGRADES,
} from '../game/data/shop';
import { ALL_TROOP_CARDS, TROOP_BY_ID } from '../game/data/troops';
import { PACK_META, RARITY_META, type PackType, type Rarity, type TroopPackType } from '../game/types';
import { game } from '../game/engine/instance';
import { PackArt } from './PackArt';
import { Panel } from './Panel';
import { Icon, roleIcon } from './Icon';

const PACK_SHELF: PackType[] = ['basic', 'advanced', 'magic', 'elite', 'relic'];

const LOCK_TEXT: Record<PackType, string> = {
  basic: '',
  advanced: 'Unlock at the Barracks Charter (Vanguard)',
  magic: 'Unlock at the Temple Charter (Arcana)',
  elite: 'Unlock at the Garrison Charter (Crown)',
  relic: 'Prestige once to awaken the Relic Vault',
};

function Stars({ rarity }: { rarity: Rarity }) {
  const rm = RARITY_META[rarity];
  const max = Math.max(4, rm.stars);
  return (
    <span className="stars" style={{ color: rm.color }} aria-label={`${rm.label} rarity`}>
      {'★'.repeat(rm.stars)}
      <span className="stars-off">{'★'.repeat(Math.max(0, max - rm.stars))}</span>
    </span>
  );
}

export function ShopPanel() {
  const hud = useRunStore();
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const rackFull = hud.totalPacks >= power.maxPacks;

  return (
    <Panel
      panel="shop"
      title="Guild Market"
      kicker="Spend it while the banners fly"
      icon="store"
      accent="#f0c75e"
      headerExtra={
        <div className="purse-chip" title={`Starting purse ${hud.goldStartAllowance}${hud.goldCarried > 0 ? ` + ${hud.goldCarried} Royal Grant` : ''}`}>
          <Icon name="coins" size={15} />
          <b>{hud.gold}</b>
          <span>gold</span>
          {hud.goldCarried > 0 && <em>incl. +{hud.goldCarried} grant</em>}
        </div>
      }
    >
      <div className="shop-intro">
        <p>
          Deals refresh for <b>1 gold</b>. Every pack lands on the battlefield as a real pack — tap it to open.
          Unspent run gold is lost when the run ends.
        </p>
        {rackFull && (
          <div className="notice-line warn">
            <Icon name="package" size={14} /> Pack rack full ({hud.totalPacks}/{power.maxPacks}). Open a pack on the field before buying more.
          </div>
        )}
      </div>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Rotating offers</div>
            <h3>Today's Deals</h3>
          </div>
          <button
            type="button"
            className="btn ghost sm"
            disabled={hud.gold < 1 || !!hud.summary}
            onClick={() => game.refreshDeals()}
            title="Replace every deal for 1 gold"
          >
            <Icon name="refresh" size={14} /> Refresh deals · 1 <Icon name="coins" size={12} />
          </button>
        </div>
        {hud.deals.length === 0 ? (
          <div className="empty-note">No offers right now. Refresh the market.</div>
        ) : (
          <div className="deals-grid">
            {hud.deals.map((deal) => {
              const pm = PACK_META[deal.packType];
              const isRelic = deal.packType === 'relic';
              const full = power.packCosts[deal.packType];
              const price = Math.max(1, Math.round(full * (1 - deal.discount)));
              const blockedByRack = !isRelic && rackFull;
              const can = !deal.sold && hud.gold >= price && !blockedByRack && (deal.packType === 'relic' || power.unlockedPacks.includes(deal.packType));
              return (
                <article
                  key={deal.id}
                  className={`deal-card ${deal.sold ? 'sold' : ''}`}
                  style={{ '--pack-color': pm.color } as CSSProperties}
                >
                  <span className="deal-ribbon">−{Math.round(deal.discount * 100)}%</span>
                  <div className="deal-art">
                    <PackArt type={deal.packType} width={64} iconSize={25} />
                  </div>
                  <div className="deal-info">
                    <div className="deal-name">{pm.short} Pack</div>
                    <div className="deal-note">
                      {isRelic ? 'Stored in Relic Vault' : `+${Math.round(deal.rarityBonus * 100)}% rarity luck`}
                    </div>
                    <div className="deal-price">
                      <s>{full}</s>
                      <b>{price}</b>
                      <span>gold</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn gold sm deal-buy"
                    disabled={!can}
                    onClick={() => game.buyDeal(deal.id)}
                    title={blockedByRack ? 'Pack rack is full' : deal.sold ? 'Already claimed' : hud.gold < price ? 'Not enough gold' : ''}
                  >
                    {deal.sold ? 'Claimed' : blockedByRack ? 'Rack full' : 'Claim'}
                  </button>
                </article>
              );
            })}
          </div>
        )}
        <div className="section-foot">Refreshes this run: {hud.refreshCount} · Deals get better with Folium and skill upgrades.</div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Direct from the guild</div>
            <h3>Troop Packs</h3>
          </div>
          <span className="small-count"><Icon name="package" size={13} /> {hud.totalPacks}/{power.maxPacks} on field</span>
        </div>
        <div className="shelf-grid">
          {PACK_SHELF.map((type) => {
            const pm = PACK_META[type];
            const isRelic = type === 'relic';
            const unlocked = isRelic ? power.relicVaultUnlocked : power.unlockedPacks.includes(type);
            const price = power.packCosts[type];
            const blockedByRack = !isRelic && rackFull;
            const can = unlocked && hud.gold >= price && !blockedByRack;
            const odds: { rarity: Rarity; pct: number }[] = isRelic
              ? (Object.keys(pm.weights) as Rarity[]).filter((r) => pm.weights[r] > 0).map((r) => ({ rarity: r, pct: pm.weights[r] }))
              : troopPackOdds(type as TroopPackType, power.unlockedTroops);
            const storeLabel = isRelic ? 'Buy & store' : blockedByRack ? 'Rack full' : `Buy · ${price}`;
            return (
              <article
                key={type}
                className={`shelf-card ${unlocked ? '' : 'locked'}`}
                style={{ '--pack-color': pm.color, '--pack-glow': pm.glow } as CSSProperties}
              >
                <div className="shelf-art">
                  <PackArt type={type} width={78} iconSize={30} />
                </div>
                <div className="shelf-info">
                  <div className="shelf-title-row">
                    <h4>{pm.label}</h4>
                    <span className="price-tag"><Icon name="coins" size={12} /> {price}</span>
                  </div>
                  <p className="shelf-tag">{pm.tagline}</p>
                  {!isRelic && (
                    <div className="shelf-spoils">
                      <span><Icon name="gem" size={11} /> +{PACK_DIAMONDS[type]} on open</span>
                      <span><Icon name="sparkles" size={11} /> {pm.spawner} · every {Math.round(pm.baseInterval ?? 30)}s base</span>
                    </div>
                  )}
                  {isRelic && (
                    <div className="shelf-spoils">
                      <span><Icon name="vault" size={11} /> Opens from the Relics tab</span>
                      <span><Icon name="sparkles" size={11} /> Duplicates grant Folium</span>
                    </div>
                  )}
                  <div className="odds-row">
                    {odds.map((o) => (
                      <span key={o.rarity} className={`odd odd-${o.rarity}`}>{RARITY_META[o.rarity].label.slice(0, 3)} {o.pct}%</span>
                    ))}
                  </div>
                  {!unlocked && (
                    <div className="lock-line"><Icon name="lock" size={12} /> {LOCK_TEXT[type]}</div>
                  )}
                </div>
                <button
                  type="button"
                  className={`btn gold shelf-buy ${isRelic ? 'teal' : ''}`}
                  disabled={!can}
                  onClick={() => game.buyPack(type)}
                  title={!unlocked ? LOCK_TEXT[type] : blockedByRack ? 'Open a pack on the field first' : hud.gold < price ? 'Not enough gold' : ''}
                >
                  {unlocked ? <><Icon name={isRelic ? 'vault' : 'coins'} size={14} /> {storeLabel}</> : <><Icon name="lock" size={14} /> Locked</>}
                </button>
              </article>
            );
          })}
        </div>
        <div className="section-foot">
          Every troop pack shares the same tier odds: Common 44%, Rare 30%, Epic 16%, Legendary 6%, Folium 4%. Tiers with no card in a pack are left out. Every card in a tier has an equal chance. Rarity luck shifts the odds toward rarer tiers. Legendary cards grant {CARD_FOLIUM.legendary} Folium and Folium cards grant {CARD_FOLIUM.folium}.
        </div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">This run only</div>
            <h3>Field Upgrades</h3>
          </div>
          <span className="small-count">Reset when the run ends</span>
        </div>
        <div className="upgrades-grid">
          {RUN_UPGRADES.map((u) => {
            const rank = hud.upgrades[u.id];
            const max = u.costs.length;
            const cost = rank < max ? u.costs[rank] : null;
            const can = cost !== null && hud.gold >= cost;
            return (
              <article key={u.id} className="upgrade-card">
                <span className="upgrade-icon"><Icon name={u.icon} size={20} /></span>
                <div className="upgrade-info">
                  <div className="upgrade-head">
                    <b>{u.name}</b>
                    <span className="rank-pips" title={`Rank ${rank} of ${max}`}>
                      {Array.from({ length: max }).map((_, i) => <i key={i} className={i < rank ? 'on' : ''} />)}
                    </span>
                  </div>
                  <p>{u.description}</p>
                </div>
                <button
                  type="button"
                  className="btn ghost sm upgrade-buy"
                  disabled={!can}
                  onClick={() => game.buyRunUpgrade(u.id)}
                  title={cost === null ? 'Maxed for this run' : hud.gold < cost ? 'Not enough gold' : ''}
                >
                  {cost === null ? 'Maxed' : <><Icon name="coins" size={13} /> {cost}</>}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </Panel>
  );
}

export function ArmyPanel() {
  const hud = useRunStore();
  const meta = useMetaStore();
  const [tab, setTab] = useState<'army' | 'collection'>('army');
  const discovered = useMemo(() => new Set(meta.discoveredTroops), [meta.discoveredTroops]);

  const groups = useMemo(() => {
    return [...hud.armyGroups].sort((a, b) => b.count - a.count).map((g) => ({ ...g, def: TROOP_BY_ID[g.troopId] })).filter((g) => g.def);
  }, [hud.armyGroups]);

  const packBadge: Record<string, string> = {
    basic: 'Basic Pack', advanced: 'Advanced Pack', magic: 'Magic Pack', elite: 'Elite Pack',
  };

  return (
    <Panel
      panel="army"
      title="The Host"
      kicker="Greyhaven's defenders"
      icon="users"
      accent="#6fb5ff"
      headerExtra={
        <div className="purse-chip blue">
          <Icon name="users" size={15} />
          <b>{hud.armyCount}/{hud.armyCap}</b>
          <span>army</span>
        </div>
      }
    >
      <div className="army-topline">
        <div className="army-cap-bar">
          <div className="bar"><span style={{ width: `${hud.armyCap > 0 ? Math.min(100, (hud.armyCount / hud.armyCap) * 100) : 0}%` }} /></div>
          <em>{Math.max(0, hud.armyCap - hud.armyCount)} slots free</em>
        </div>
        <div className="inline-tabs" role="tablist" aria-label="Army views">
          <button type="button" role="tab" aria-selected={tab === 'army'} className={tab === 'army' ? 'active' : ''} onClick={() => setTab('army')}>
            <Icon name="swords" size={14} /> Army ({hud.armyCount})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'collection'} className={tab === 'collection' ? 'active' : ''} onClick={() => setTab('collection')}>
            <Icon name="bookopen" size={14} /> Collection ({discovered.size}/{ALL_TROOP_CARDS.length})
          </button>
        </div>
      </div>

      {tab === 'army' ? (
        <div className="army-tab">
          <div className="section-foot army-hint">
            Every opened pack adds one troop until the army is full. When it is full, extra cards convert into diamonds:
            {' '}Common {ARMY_FULL_DIAMONDS.common} · Rare {ARMY_FULL_DIAMONDS.uncommon} · Epic {ARMY_FULL_DIAMONDS.rare} · Legendary {ARMY_FULL_DIAMONDS.legendary} · Folium {ARMY_FULL_DIAMONDS.folium}.
          </div>
          {groups.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Icon name="users" size={36} /></div>
              <h3>The plaza is quiet</h3>
              <p>Buy a Basic Pack in the Market or wait for the Tavern to toss one. Tap a glowing pack on the field, then tap it again to add its troop to your host.</p>
              <button type="button" className="btn gold" onClick={() => game.closePanel()}><Icon name="play" size={14} /> Back to the field</button>
            </div>
          ) : (
            <div className="army-list">
              {groups.map((g) => {
                const def = g.def!;
                const rc = RARITY_META[def.rarity].color;
                return (
                  <article key={def.id} className="army-row" style={{ '--rc': rc } as CSSProperties}>
                    <span className="ar-icon"><Icon name={roleIcon(def.role)} size={20} /></span>
                    <div className="ar-main">
                      <div className="ar-top">
                        <b>{def.name}</b>
                        <Stars rarity={def.rarity} />
                        <span className="role-chip">{def.role}</span>
                        <span className="pack-chip-mini">{packBadge[def.pack]}</span>
                      </div>
                      <div className="ar-title">{def.title}</div>
                      {def.ability && (
                        <div className="ar-ability">
                          <Icon name="sparkles" size={12} /> <b>{def.ability.name}:</b> {def.ability.description}
                        </div>
                      )}
                      <div className="ar-hp">
                        <div className="bar"><span style={{ width: `${Math.round(g.hpPct * 100)}%` }} /></div>
                        <em>{Math.round(g.hpPct * 100)}% HP</em>
                      </div>
                    </div>
                    <div className="ar-count" title={`${g.count} in the army`}>×{g.count}</div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="collection-tab">
          <div className="section-foot army-hint">
            Every unique card discovered grants a one-time diamond bonus. Milestones at 5, 10, 15... grant extra diamonds.
          </div>
          <div className="collection-grid">
            {ALL_TROOP_CARDS.map((def) => {
              const owned = discovered.has(def.id);
              const rc = RARITY_META[def.rarity].color;
              if (!owned) {
                return (
                  <article key={def.id} className="coll-card locked" aria-label={`Undiscovered ${def.role} from ${packBadge[def.pack]}`}>
                    <div className="coll-head">
                      <span className="coll-icon"><Icon name="lock" size={18} /></span>
                      <div>
                        <div className="coll-name">Undiscovered</div>
                        <div className="coll-sub">{packBadge[def.pack]} · {def.role}</div>
                      </div>
                    </div>
                    <div className="coll-locked-body">
                      <Icon name={roleIcon(def.role)} size={22} />
                      <span>Open {packBadge[def.pack]}s to discover this card.</span>
                    </div>
                  </article>
                );
              }
              const s = def.stats;
              return (
                <article key={def.id} className="coll-card" style={{ '--rc': rc } as CSSProperties}>
                  <div className="coll-head">
                    <span className="coll-icon"><Icon name={roleIcon(def.role)} size={18} /></span>
                    <div>
                      <div className="coll-name">{def.name}</div>
                      <div className="coll-sub"><Stars rarity={def.rarity} /> · {def.title}</div>
                    </div>
                  </div>
                  <div className="coll-meta">
                    <span className="role-chip">{def.role}</span>
                    <span className="pack-chip-mini">{packBadge[def.pack]}</span>
                    {def.special && <span className="special-chip">Oathsworn</span>}
                    {def.foliumOf && <span className="special-chip">Folium</span>}
                  </div>
                  <div className="stat-grid">
                    <span><em>HP</em><b>{Math.round(s.hp)}</b></span>
                    <span><em>DMG</em><b>{s.damage}</b></span>
                    <span><em>ATK/s</em><b>{s.attackSpeed}</b></span>
                    <span><em>RNG</em><b>{s.range}</b></span>
                    <span><em>ARM</em><b>{Math.round(s.armor * 100)}%</b></span>
                    <span><em>MOVE</em><b>{s.moveSpeed}</b></span>
                  </div>
                  {def.ability && (
                    <div className="coll-ability"><b>{def.ability.name}</b> — {def.ability.description}</div>
                  )}
                  <p className="coll-lore">{def.lore}</p>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}
