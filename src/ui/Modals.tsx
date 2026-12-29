import type { CSSProperties } from 'react';
import { useRunStore, useUiStore } from '../game/stores';
import { RELIC_BY_ID, RELIC_CATEGORIES } from '../game/data/relics';
import { TROOP_BY_ID } from '../game/data/troops';
import {
  PACK_META, RARITY_META,
  type BonusKey, type MetaState, type MissionPopup, type PrestigeResult, type RevealState, type RunSummary,
} from '../game/types';
import { useCloudStore, resolveConflict, type CloudConflict } from '../game/cloudSave';
import { game } from '../game/engine/instance';
import { PackArt } from './PackArt';
import { TroopPreview } from './TroopPreview';
import { Icon, roleIcon } from './Icon';
import { formatBonusLine } from '../game/types';

function fmtNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pack reveal (troop or relic)
// ─────────────────────────────────────────────────────────────────────────────

function TroopReveal({ reveal }: { reveal: Extract<RevealState, { kind: 'troop' }> }) {
  const def = TROOP_BY_ID[reveal.troopId];
  if (!def) return null;
  const rm = RARITY_META[def.rarity];
  const pm = PACK_META[reveal.packType];
  const stats = def.stats;
  const style = { '--rc': rm.color, '--rg': rm.glow, '--pack-color': pm.color } as CSSProperties;
  return (
    <div
      className={`modal-overlay reveal-overlay rarity-${def.rarity}`}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-label={`${def.name} revealed`}
    >
      <div className="reveal-rays" aria-hidden="true" />
      <div className="reveal-card">
        <div className="reveal-head">
          <div className="reveal-packline">
            <PackArt type={reveal.packType} width={36} iconSize={15} />
            <span>{pm.label} opened</span>
          </div>
          {reveal.isNew ? <span className="new-badge">New Card</span> : <span className="dup-badge">Reinforcement</span>}
        </div>

        <div className="reveal-main">
          <div className="reveal-stage">
            <div className="reveal-stage-glow" aria-hidden="true" />
            <TroopPreview def={def} />
            <div className="reveal-rarity">
              <span className="stars">{'★'.repeat(rm.stars)}<span className="stars-off">{'★'.repeat(Math.max(0, Math.max(4, rm.stars) - rm.stars))}</span></span>
              <span>{rm.label}</span>
            </div>
          </div>

          <div className="reveal-info">
            <div className="reveal-role">
              <span className="role-chip"><Icon name={roleIcon(def.role)} size={12} /> {def.role}</span>
              <span className="reveal-title-small">{def.title}</span>
            </div>
            <h2 className="reveal-name">{def.name}</h2>
            {def.ability && (
              <div className="reveal-ability">
                <span><Icon name="sparkles" size={14} /> <b>{def.ability.name}</b></span>
                <p>{def.ability.description}</p>
              </div>
            )}
            <div className="reveal-stats">
              <span><em>HP</em><b>{Math.round(stats.hp)}</b></span>
              <span><em>Damage</em><b>{stats.damage}</b></span>
              <span><em>ATK / s</em><b>{stats.attackSpeed}</b></span>
              <span><em>Range</em><b>{stats.range}</b></span>
              <span><em>Armor</em><b>{Math.round(stats.armor * 100)}%</b></span>
              <span><em>Move</em><b>{stats.moveSpeed}</b></span>
            </div>
            <p className="reveal-lore">“{def.lore}”</p>
          </div>
        </div>

        <div className="reveal-outcome">
          {reveal.converted ? (
            <div className="outcome-line warn">
              <Icon name="gem" size={16} />
              <span><b>Army full.</b> {def.name} converted into <b>+{fmtNum(reveal.convertedDiamonds)} diamonds</b>.</span>
            </div>
          ) : (
            <div className="outcome-line good">
              <Icon name="check" size={16} />
              <span><b>{def.name}</b> joined your army.</span>
            </div>
          )}
          <div className="reward-row">
            <span className="reward-chip diamond"><Icon name="gem" size={13} /> +{fmtNum(reveal.packDiamonds)} diamonds</span>
            {reveal.folium > 0 && <span className="reward-chip folium"><Icon name="sparkles" size={13} /> +{fmtNum(reveal.folium)} Folium</span>}
            {reveal.isNew && <span className="reward-chip collection"><Icon name="bookopen" size={13} /> New card bonus included</span>}
          </div>
        </div>

        <div className="reveal-actions">
          <button type="button" className="btn reveal-btn" autoFocus onClick={() => game.closeReveal()}>
            <Icon name={reveal.converted ? 'check' : 'sword'} size={16} />
            {reveal.converted ? 'Continue' : 'Add to Army'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RelicReveal({ reveal }: { reveal: Extract<RevealState, { kind: 'relic' }> }) {
  const relic = RELIC_BY_ID[reveal.relicId];
  if (!relic) return null;
  const rm = RARITY_META[relic.rarity];
  const cat = RELIC_CATEGORIES[relic.category];
  const style = { '--rc': rm.color, '--rg': rm.glow, '--cat': cat.color } as CSSProperties;
  const effectKeys = Object.keys(relic.effects) as BonusKey[];
  return (
    <div
      className={`modal-overlay reveal-overlay relic-reveal rarity-${relic.rarity}`}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-label={`Relic revealed: ${relic.name}`}
    >
      <div className="reveal-rays" aria-hidden="true" />
      <div className="reveal-card relic-reveal-card">
        <div className="reveal-head">
          <div className="reveal-packline">
            <PackArt type="relic" width={36} iconSize={15} />
            <span>Relic Pack opened</span>
          </div>
          {reveal.isNew ? <span className="new-badge">New Relic</span> : <span className="dup-badge">Duplicate</span>}
        </div>

        <div className="relic-reveal-stage">
          <div className="relic-orbit" aria-hidden="true"><span /><span /><span /></div>
          <div className="relic-big-icon"><Icon name={relic.icon} size={68} strokeWidth={1.5} /></div>
          <div className="reveal-rarity">
            <span className="stars">{'★'.repeat(rm.stars)}<span className="stars-off">{'★'.repeat(4 - rm.stars)}</span></span>
            <span>{rm.label} · {cat.label}</span>
          </div>
        </div>

        <div className="relic-reveal-info">
          <h2 className="reveal-name">{relic.name}</h2>
          <ul className="relic-reveal-effects">
            {effectKeys.map((key) => (
              <li key={key}><Icon name="sparkles" size={13} /> {formatBonusLine(key, relic.effects[key] ?? 0)}</li>
            ))}
          </ul>
          <p className="reveal-lore">“{relic.lore}”</p>
          <div className="resonance-hint">
            <Icon name={cat.icon} size={13} />
            <span>Resonance — equip 3× {cat.label}: <b>{cat.resonanceText}</b></span>
          </div>
        </div>

        <div className="reveal-outcome">
          {reveal.isNew ? (
            <div className="outcome-line good">
              <Icon name="vault" size={16} />
              <span><b>{relic.name}</b> has been added to your Relic Vault.</span>
            </div>
          ) : (
            <div className="outcome-line warn">
              <Icon name="sparkles" size={16} />
              <span>Duplicate relic converted into <b>+{fmtNum(reveal.dupeFolium)} Folium</b>.</span>
            </div>
          )}
          {reveal.isNew && !reveal.canEquipNow && (
            <div className="outcome-note"><Icon name="info" size={13} /> All relic slots are full. Unequip one in the Relics tab to equip this relic.</div>
          )}
        </div>

        <div className="reveal-actions">
          {reveal.isNew && reveal.canEquipNow && (
            <button
              type="button"
              className="btn teal reveal-btn"
              onClick={() => {
                game.equipRelic(relic.id);
                game.closeReveal();
              }}
            >
              <Icon name="plus" size={16} /> Equip Now
            </button>
          )}
          <button
            type="button"
            className={`btn ${reveal.isNew && reveal.canEquipNow ? 'ghost' : 'teal'} reveal-btn`}
            autoFocus
            onClick={() => game.closeReveal()}
          >
            <Icon name="check" size={16} /> {reveal.isNew ? 'Keep in Vault' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}

function RevealModal({ reveal }: { reveal: RevealState }) {
  return reveal.kind === 'troop' ? <TroopReveal reveal={reveal} /> : <RelicReveal reveal={reveal} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Run summary
// ─────────────────────────────────────────────────────────────────────────────

function RunSummaryModal({ summary }: { summary: RunSummary }) {
  const complete = summary.kind === 'complete';
  return (
    <div className="modal-overlay summary-overlay" role="dialog" aria-modal="true" aria-label={complete ? 'Run complete' : 'Run defeated'}>
      <div className={`summary-card ${complete ? 'victory' : 'defeat'}`}>
        <div className="summary-crest"><Icon name={complete ? 'crown' : 'skull'} size={34} /></div>
        <div className="summary-kicker">
          {complete ? `Run complete · Prestige ${summary.prestige}` : `Defeat · Prestige ${summary.prestige}`}
        </div>
        <h2>{complete ? 'Greyhaven Stands' : 'The Town Has Fallen'}</h2>
        <p className="summary-sub">
          {complete
            ? summary.overtimeCleared > 0
              ? `${summary.wavesCleared} waves cleared, including ${summary.overtimeCleared} overtime wave${summary.overtimeCleared === 1 ? '' : 's'}. The realm will sing of this life.`
              : 'Three waves, three bosses, one town still standing. The realm remembers your name.'
            : `${summary.wavesCleared} wave${summary.wavesCleared === 1 ? '' : 's'} held before the walls broke. Your oaths, relics, Folium, and discoveries remain.`}
        </p>

        <div className="summary-grave">
          <div className="summary-gems" aria-label={`${summary.graveDiamonds} of 3 graveyard diamonds`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < summary.graveDiamonds ? 'on' : ''}><Icon name="gem" size={20} /></span>
            ))}
          </div>
          <span>
            {summary.graveActive
              ? 'The graveyard is awake — Prestige and the Folium Market are ready.'
              : `${summary.graveDiamonds}/3 graveyard diamonds remembered.`}
          </span>
        </div>

        <div className="summary-stats">
          <span><em>Waves cleared</em><b>{summary.wavesCleared}</b></span>
          <span><em>Time on field</em><b>{fmtTime(summary.time)}</b></span>
          <span><em>Packs opened</em><b>{summary.packsOpened}</b></span>
          <span><em>Enemies defeated</em><b>{summary.enemiesDefeated}</b></span>
          <span><em>Bosses defeated</em><b>{summary.bossesDefeated}</b></span>
          <span className="diamond"><em>Diamonds earned</em><b>{summary.diamonds.toFixed(1)}</b></span>
          <span className="folium"><em>Folium earned</em><b>{summary.folium.toFixed(1)}</b></span>
          <span className="gold"><em>Gold earned</em><b>{Math.round(summary.goldEarned)}</b></span>
        </div>

        <div className="summary-grant">
          <Icon name="coins" size={17} />
          <span><b>Royal Grant secured:</b> +{summary.runRewardGold} gold will be added to your next new run (on top of your {complete ? 'allowance' : 'starting allowance'}).</span>
        </div>
        {summary.relicUnlocked && (
          <div className="summary-unlock">
            <Icon name="vault" size={15} />
            <span>Relic Vault open. Buy Relic Packs in the Market and open them in the Relics tab.</span>
          </div>
        )}

        <div className="summary-actions">
          <button type="button" className={`btn ${complete ? 'gold' : 'gold'} summary-main`} autoFocus onClick={() => game.startNewRun()}>
            <Icon name="play" size={17} /> New Run
          </button>
          {complete && (
            <button type="button" className="btn teal" onClick={() => game.continueOvertime()}>
              <Icon name="flame" size={16} /> March On — Overtime
            </button>
          )}
          {summary.graveActive && (
            <button
              type="button"
              className="btn violet"
              onClick={() => {
                game.startNewRun();
                game.openPanel('graveyard');
              }}
            >
              <Icon name="landmark" size={16} /> Graveyard
            </button>
          )}
        </div>
        {complete && (
          <div className="summary-note">
            <Icon name="info" size={13} />
            Marching On keeps the fight going into Overtime: stronger foes, an extra grave reward, and no new Royal Grant banked yet.
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Prestige celebration
// ─────────────────────────────────────────────────────────────────────────────

function PrestigeCelebration({ result }: { result: PrestigeResult }) {
  const p = result.newPrestige;
  return (
    <div className="modal-overlay prestige-overlay" role="dialog" aria-modal="true" aria-label={`Prestige ${p}`}>
      <div className="prestige-rays" aria-hidden="true" />
      <div className="prestige-card">
        <div className="prestige-crest"><Icon name="landmark" size={40} /></div>
        <div className="prestige-kicker">The grave remembers · a new life begins</div>
        <h2>Prestige {p}</h2>
        <p className="prestige-sub">
          Your run, gold, army, diamonds, and diamond-bought oaths are offered to the grave. Folium, Folium boons,
          Folium oaths, relics, cards, and discovered enemies stay with you — and the world returns harder, richer, and hungrier.
        </p>

        <div className="prestige-reward-grid">
          <div className="pr-tile folium"><Icon name="sparkles" size={20} /><b>+{result.foliumGained}</b><em>Folium Diamonds</em></div>
          <div className="pr-tile diamond"><Icon name="gem" size={20} /><b>+{result.diamondsGained}</b><em>Diamonds</em></div>
          <div className="pr-tile"><Icon name="sparkles" size={18} /><b>×{result.diamondMult.toFixed(2)}</b><em>Diamond earnings</em></div>
          <div className="pr-tile"><Icon name="flame" size={18} /><b>×{result.foliumMult.toFixed(2)}</b><em>Folium earnings</em></div>
          <div className="pr-tile"><Icon name="skull" size={18} /><b>×{result.enemyHpMult.toFixed(2)}</b><em>Enemy health (harder)</em></div>
          <div className="pr-tile"><Icon name="heartpulse" size={18} /><b>+{p * 6}%</b><em>Blessing: troop damage &amp; health</em></div>
        </div>

        <div className={`prestige-unlock ${result.relicPacksUnlocked ? 'unlocked' : ''}`}>
          <Icon name={result.relicPacksUnlocked ? 'vault' : 'lock'} size={19} />
          <span>
            {result.relicPacksUnlocked
              ? p === 1
                ? <><b>Relic Packs are unlocked!</b> The Relic Vault is open, Relic Packs now appear in the Guild Market, and the first relic branch of the Oath Tree awakens.</>
                : <><b>The Relic Vault remains open.</b> New Relic Packs are waiting in the Market, and rarer relics can now be found.</>
              : 'The Relic Vault remains sealed.'}
          </span>
        </div>

        <button type="button" className="btn gold prestige-continue" autoFocus onClick={() => game.closePrestige()}>
          <Icon name="play" size={17} /> Begin the Next Life
        </button>
        <div className="prestige-foot">Your new run has already begun with your full starting allowance, a fresh diamond purse of +{result.diamondsGained}, and +{result.foliumGained} Folium.</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Mission oath popup
// ─────────────────────────────────────────────────────────────────────────────

function MissionPopupCard({ popup }: { popup: MissionPopup }) {
  return (
    <div className="modal-overlay mission-overlay" role="dialog" aria-modal="true" aria-label={`Mission oath fulfilled: ${popup.nodeName}`}>
      <div className="mission-card" style={{ '--bc': popup.color } as CSSProperties}>
        <div className="mission-burst" aria-hidden="true" />
        <div className="mission-seal"><Icon name="scrolltext" size={28} /></div>
        <div className="mission-kicker">Great deed accomplished</div>
        <h3>{popup.missionName}</h3>
        <div className="mission-unlocks-line">
          <span className="mission-branch">{popup.branchName}</span>
          <Icon name="arrowright" size={14} />
          <span className="mission-oath">{popup.nodeName}</span>
        </div>
        <div className="mission-reward">
          <em>Permanent oath reward</em>
          <b>{popup.rewardText}</b>
        </div>
        <div className="mission-note">This oath is now sworn for every life to come.</div>
        <button type="button" className="btn mission-btn" autoFocus onClick={() => game.dismissMissionPopup()}>
          <Icon name="check" size={16} /> Swear the Oath
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Cloud save conflict: which copy to keep?
// ─────────────────────────────────────────────────────────────────────────────

function SaveSummary({ meta }: { meta: MetaState }) {
  const run = meta.activeRun;
  return (
    <ul className="cc-stats">
      <li><span>Diamonds</span><b>{Math.floor(meta.diamonds)}</b></li>
      <li><span>Folium</span><b>{Math.floor(meta.folium)}</b></li>
      <li><span>Prestige</span><b>{meta.prestige}</b></li>
      <li><span>Oaths sworn</span><b>{Object.keys(meta.skillNodes ?? {}).length}</b></li>
      <li><span>Cards found</span><b>{meta.discoveredTroops.length}</b></li>
      <li><span>Enemy forms</span><b>{meta.discoveredEnemies.length}</b></li>
      <li><span>Relics</span><b>{meta.ownedRelics.length}</b></li>
      <li><span>Run</span><b>{run ? `Wave ${run.waveIndex + 1} in progress` : 'No run'}</b></li>
    </ul>
  );
}

function CloudConflictModal({ conflict }: { conflict: CloudConflict }) {
  return (
    <div className="modal-overlay cc-overlay" role="dialog" aria-modal="true" aria-label="Choose which save to keep">
      <div className="cloud-conflict-card">
        <div className="cc-crest"><Icon name="refresh" size={26} /></div>
        <div className="cc-kicker">Cloud save</div>
        <h2 className="cc-title">Two saves found</h2>
        <p className="cc-sub">
          This device and your account both have progress. Choose the save to keep. The other one is replaced.
        </p>
        <div className="cc-grid">
          <button type="button" className="cc-option" onClick={() => resolveConflict('cloud')}>
            <span className="cc-tag">Cloud save</span>
            <b>Use the cloud save</b>
            <SaveSummary meta={conflict.cloud} />
          </button>
          <button type="button" className="cc-option local" onClick={() => resolveConflict('local')}>
            <span className="cc-tag">This device</span>
            <b>Keep this device’s save</b>
            <SaveSummary meta={conflict.local} />
          </button>
        </div>
        <div className="cc-foot">
          The save you pick replaces the other one. If you played on another device last, pick the cloud save.
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toasts
// ─────────────────────────────────────────────────────────────────────────────

export function ToastStack() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <button type="button" key={t.id} className={`toast tone-${t.tone}`} onClick={() => dismiss(t.id)} title="Dismiss">
          <span className="toast-icon"><Icon name={t.icon ?? 'info'} size={16} /></span>
          <span className="toast-text">
            <b>{t.title}</b>
            <span>{t.message}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export function ModalHost() {
  const reveal = useUiStore((s) => s.reveal);
  const prestigeResult = useUiStore((s) => s.prestigeResult);
  const missionPopup = useUiStore((s) => s.missionPopup);
  const summary = useRunStore((s) => s.summary);
  const conflict = useCloudStore((s) => s.conflict);
  return (
    <>
      {summary && <RunSummaryModal summary={summary} />}
      {reveal && <RevealModal reveal={reveal} />}
      {prestigeResult && <PrestigeCelebration result={prestigeResult} />}
      {!summary && !reveal && !prestigeResult && missionPopup && <MissionPopupCard popup={missionPopup} />}
      {conflict && <CloudConflictModal conflict={conflict} />}
    </>
  );
}
