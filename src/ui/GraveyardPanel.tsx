import { useMemo, useState } from 'react';
import { useMetaStore } from '../game/stores';
import { computePower } from '../game/derived';
import { prestigeRewardPreview } from '../game/progression';
import { FOLIUM_UPGRADES, foliumUpgradeCost } from '../game/data/folium';
import { formatBonusLine, type BonusKey } from '../game/types';
import { game } from '../game/engine/instance';
import { Panel } from './Panel';
import { Icon } from './Icon';

type GraveTab = 'prestige' | 'market';

export function GraveyardPanel() {
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const preview = useMemo(() => prestigeRewardPreview(meta, power), [meta, power]);
  const [tab, setTab] = useState<GraveTab>(() => (
    meta.foliumUnlocked && meta.graveDiamonds < 3 ? 'market' : 'prestige'
  ));
  const [confirming, setConfirming] = useState(false);

  const ready = meta.graveDiamonds >= 3;
  const marketOpen = meta.foliumUnlocked || meta.prestige > 0;

  const switchTab = (next: GraveTab): void => {
    setTab(next);
    setConfirming(false);
  };

  return (
    <Panel
      panel="graveyard"
      title="Eternal Graveyard"
      kicker={ready ? 'The grave is awake' : 'Three diamonds wake the dead'}
      icon="landmark"
      accent="#c79aff"
      headerExtra={
        <div className="purse-chip violet" title={`${meta.folium.toFixed(1)} Folium Diamonds`}>
          <Icon name="sparkles" size={15} />
          <b>{Math.floor(meta.folium)}</b>
          <span>Folium</span>
        </div>
      }
    >
      <div className="grave-tabs" role="tablist" aria-label="Graveyard sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'prestige'}
          className={tab === 'prestige' ? 'active' : ''}
          onClick={() => switchTab('prestige')}
        >
          <Icon name="landmark" size={16} />
          <span>Prestige</span>
          <em className={`tab-badge ${ready ? 'ready' : ''}`}>{meta.graveDiamonds}/3</em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'market'}
          className={tab === 'market' ? 'active' : ''}
          onClick={() => switchTab('market')}
        >
          <Icon name={marketOpen ? 'sparkles' : 'lock'} size={16} />
          <span>Folium Market</span>
          {!marketOpen && <em className="tab-badge locked">Locked</em>}
          {marketOpen && <em className="tab-badge">{FOLIUM_UPGRADES.length} boons</em>}
        </button>
      </div>

      {tab === 'prestige' ? (
        <div className="prestige-tab">
          <section className="grave-hero">
            <div className="grave-gems" aria-label={`${meta.graveDiamonds} of 3 graveyard diamonds`}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`grave-gem ${i < meta.graveDiamonds ? 'filled' : ''} ${ready ? 'awake' : ''}`}>
                  <span className="gem-cut"><Icon name={i < meta.graveDiamonds ? 'gem' : 'hexagon'} size={30} /></span>
                  <em>Wave {['I', 'II', 'III'][i]}</em>
                </div>
              ))}
            </div>
            <div className="grave-copy">
              <div className="section-kicker">The old pact</div>
              <h3>{ready ? 'The graveyard has awakened' : 'Three diamonds will wake the grave'}</h3>
              <p>
                Every wave you clear in a run sets one diamond into the altar. When all three are filled, Folium upgrades open
                for good and you may <b>Prestige</b>: end this life, give up your diamonds and diamond-bought oaths, and return
                stronger to a harder, richer run.
              </p>
              <div className="grave-chips">
                <span className={`pill ${ready ? 'good' : ''}`}><Icon name="gem" size={12} /> {meta.graveDiamonds}/3 this life</span>
                <span className="pill"><Icon name="landmark" size={12} /> Prestige {meta.prestige}</span>
                <span className={`pill ${marketOpen ? 'good' : ''}`}><Icon name={marketOpen ? 'sparkles' : 'lock'} size={12} /> Folium Market {marketOpen ? 'open' : 'sealed'}</span>
              </div>
            </div>
          </section>

          <div className="grave-columns">
            <section className="grave-card">
              <h4><Icon name="check" size={15} /> The grave remembers</h4>
              <ul>
                <li>All Folium Diamonds and every Folium Market boon</li>
                <li>Oaths bought with Folium, plus mission and Prestige oaths</li>
                <li>Relics, discovered troop cards, discovered enemies, and collection bonuses</li>
                <li>The Prestige blessing: +6% troop damage and health, +4% town health per Prestige</li>
              </ul>
            </section>
            <section className="grave-card">
              <h4><Icon name="refresh" size={15} /> This life is offered up</h4>
              <ul>
                <li>Current battlefield, army, packs, and wave progress</li>
                <li>Run gold, shop deals, and run-only field upgrades</li>
                <li>Your diamond purse, then it refills with the Prestige reward</li>
                <li>Every oath bought with diamonds</li>
                <li>Graveyard diamonds reset to 0/3</li>
                <li>Enemies return <b>{Math.round((1 + 0.4 * (meta.prestige + 1)) * 100)}%</b> as strong — and pay better</li>
              </ul>
            </section>
          </div>

          <section className="grave-card current-boons">
            <h4><Icon name="activity" size={15} /> Your eternal ledger</h4>
            <div className="grave-stat-grid">
              <span><em>Prestige</em><b>{meta.prestige}</b></span>
              <span><em>Diamond multiplier</em><b>×{power.diamondMult.toFixed(2)}</b></span>
              <span><em>Folium multiplier</em><b>×{power.foliumMult.toFixed(2)}</b></span>
              <span><em>Enemy health</em><b>×{power.enemyHpMult.toFixed(2)}</b></span>
              <span><em>Enemy damage</em><b>×{power.enemyDmgMult.toFixed(2)}</b></span>
              <span><em>Town health</em><b>{power.townMaxHp}</b></span>
            </div>
          </section>

          <section className="prestige-action-card">
            <div className="prestige-next">
              <div className="section-kicker">The next life · Prestige {preview.nextPrestige}</div>
              <div className="prestige-rewards">
                <span className="reward-big folium"><Icon name="sparkles" size={16} /><b>+{preview.folium}</b><em>Folium</em></span>
                <span className="reward-big diamond"><Icon name="gem" size={16} /><b>+{preview.diamonds}</b><em>Diamonds</em></span>
                <span><em>Diamond multiplier</em><b>×{preview.nextDiamondMult.toFixed(2)}</b></span>
                <span><em>Folium multiplier</em><b>×{preview.nextFoliumMult.toFixed(2)}</b></span>
              </div>
              {preview.nextPrestige === 1 && (
                <div className="unlock-callout">
                  <Icon name="vault" size={16} />
                  <span><b>Relic Packs unlock for good.</b> The Relic Vault opens, Relic Packs enter the Guild Market, and relics can be equipped for permanent build changes.</span>
                </div>
              )}
            </div>

            {!confirming ? (
              <div className="prestige-cta">
                <button
                  type="button"
                  className="btn prestige-btn"
                  disabled={!ready}
                  onClick={() => setConfirming(true)}
                  title={ready ? 'Prestige now' : 'Fill all three graveyard diamonds first'}
                >
                  <Icon name="landmark" size={18} /> {ready ? 'Prestige' : 'Grave not ready'}
                </button>
                <p>
                  {ready
                    ? 'You can Prestige at any time now, even mid-wave. This run and your current army will be offered up.'
                    : `Clear ${3 - meta.graveDiamonds} more wave${3 - meta.graveDiamonds === 1 ? '' : 's'} to fill the altar. Each life starts the count again at 0/3 until the third diamond is set.`}
                </p>
              </div>
            ) : (
              <div className="confirm-box">
                <h5><Icon name="trianglealert" size={16} /> Offer this life to the grave?</h5>
                <p>
                  Your current run, gold, army, packs, diamonds, diamond-bought oaths, and {meta.graveDiamonds}/3 graveyard diamonds will reset.
                  You keep Folium, Folium Market boons, Folium-bought oaths, relics, cards, discovered enemies, mission oaths, and your Prestige blessing.
                </p>
                <div className="confirm-actions">
                  <button type="button" className="btn prestige-btn" onClick={() => game.prestige()}>
                    <Icon name="landmark" size={16} /> Yes, Prestige {preview.nextPrestige}
                  </button>
                  <button type="button" className="btn ghost" onClick={() => setConfirming(false)}>
                    Not yet
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="market-tab">
          {!marketOpen ? (
            <div className="empty-state">
              <div className="empty-icon violet"><Icon name="lock" size={36} /></div>
              <h3>The Folium Market is sealed</h3>
              <p>
                Fill all three graveyard diamonds in a single run to awaken the grave. The market opens the moment the third diamond is set —
                and stays open forever after your first Prestige.
              </p>
              <button type="button" className="btn" onClick={() => switchTab('prestige')}>
                <Icon name="landmark" size={15} /> Go to Prestige
              </button>
            </div>
          ) : (
            <>
              <div className="market-intro">
                <div>
                  <div className="section-kicker">Permanent global upgrades</div>
                  <h3>Folium Boons</h3>
                  <p>
                    Folium Diamonds come from Folium-form enemies, rarer cards, elite enemies, bosses, waves, Relic duplicates, and every Prestige.
                    These boons and your Folium never reset. Spend Folium below — Prestige is the fastest way to earn more.
                  </p>
                </div>
                <div className="market-purse">
                  <span><Icon name="sparkles" size={18} /> <b>{meta.folium.toFixed(1)}</b></span>
                  <em>Folium Diamonds</em>
                </div>
              </div>
              <div className="folium-grid">
                {FOLIUM_UPGRADES.map((def) => {
                  const rank = meta.foliumUpgrades[def.id] ?? 0;
                  const maxed = rank >= def.maxRank;
                  const cost = maxed ? null : foliumUpgradeCost(def, rank);
                  const can = cost !== null && meta.folium >= cost;
                  const perRank = (Object.keys(def.effectPerRank) as BonusKey[])
                    .map((k) => formatBonusLine(k, def.effectPerRank[k] ?? 0))
                    .join(' · ');
                  return (
                    <article key={def.id} className={`folium-card ${maxed ? 'maxed' : ''}`}>
                      <div className="folium-head">
                        <span className="folium-icon"><Icon name={def.icon} size={20} /></span>
                        <div className="folium-name-wrap">
                          <b>{def.name}</b>
                          <em>Rank {rank}/{def.maxRank}</em>
                        </div>
                      </div>
                      <p className="folium-desc">{def.description}</p>
                      <div className="folium-per-rank"><Icon name="sparkles" size={11} /> Per rank: {perRank}</div>
                      <div className="rank-pips">
                        {Array.from({ length: def.maxRank }).map((_, i) => <i key={i} className={i < rank ? 'on' : ''} />)}
                      </div>
                      <button
                        type="button"
                        className="btn violet sm"
                        disabled={!can}
                        onClick={() => game.purchaseFoliumUpgrade(def.id)}
                        title={maxed ? 'Highest rank reached' : meta.folium < (cost ?? 0) ? 'Not enough Folium' : ''}
                      >
                        {maxed ? <><Icon name="check" size={13} /> Maxed</> : <><Icon name="sparkles" size={13} /> {cost} Folium</>}
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </Panel>
  );
}
