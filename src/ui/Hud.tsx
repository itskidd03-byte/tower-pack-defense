import { useMemo } from 'react';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower } from '../game/derived';
import { getActiveMissions, getNodeStatus } from '../game/progression';
import { SKILL_NODES } from '../game/data/skills';
import { game } from '../game/engine/instance';
import { Icon } from './Icon';

function townPct(hp: number, max: number): number {
  if (max <= 0) return 0;
  return Math.max(0, Math.min(100, (hp / max) * 100));
}

export function TopHud() {
  const hud = useRunStore();
  const meta = useMetaStore();
  const hpPct = townPct(hud.townHp, hud.townMaxHp);
  const lowHp = hpPct < 30;
  const remaining = Math.max(0, Math.ceil(hud.waveDuration - hud.waveTime));
  const wavePct = hud.finalPhase || hud.intermission ? 100 : Math.max(0, Math.min(100, (hud.waveTime / hud.waveDuration) * 100));
  const timerText = hud.finalPhase ? 'BOSS' : hud.intermission ? 'NEXT' : `${remaining}s`;
  const waveHeading = hud.finalPhase ? 'Boss Encounter' : hud.intermission ? 'Next Wave' : hud.waveLabel;
  const waveSub = hud.finalPhase
    ? 'Slay the boss and every foe'
    : hud.intermission
      ? 'Regroup · spend gold · open packs'
      : remaining > 0
        ? 'until the boss arrives'
        : 'The boss approaches';
  const graveReady = meta.graveDiamonds >= 3;

  const skillsReady = useMemo(() => {
    const power = computePower(meta);
    return SKILL_NODES.some((n) => getNodeStatus(n, meta, power).canBuy);
  }, [meta]);

  return (
    <header className="top-hud">
      <div className="hud-left">
        <div
          className={`hud-card town-card ${lowHp ? 'danger' : ''}`}
          title={`Town health ${hud.townHp} / ${hud.townMaxHp}`}
        >
          <div className="town-crest">
            <Icon name="castle" size={20} />
          </div>
          <div className="town-info">
            <div className="town-line">
              <span className="hud-label">Town</span>
              <span className="town-hp">
                {hud.townHp}
                <em>/{hud.townMaxHp}</em>
              </span>
            </div>
            <div className="bar town-bar">
              <span style={{ width: `${hpPct}%` }} />
            </div>
          </div>
        </div>

        <div className={`hud-card wave-card ${hud.finalPhase ? 'boss-phase' : ''}`}>
          <div className="wave-top">
            <span className="hud-label">{waveHeading}</span>
            <span className="wave-timer">{timerText}</span>
          </div>
          <div className="bar wave-bar">
            <span style={{ width: `${wavePct}%` }} />
          </div>
          <div className="wave-sub">{waveSub}</div>
        </div>
      </div>

      <div className="hud-right">
        <div className="currency-bar">
          <div
            className="currency-chip gold"
            title={`${hud.gold} gold now · starting purse ${hud.goldStartAllowance}${hud.goldCarried > 0 ? ` + ${hud.goldCarried} Royal Grant` : ''}`}
          >
            <span className="chip-icon"><Icon name="coins" size={16} /></span>
            <span className="chip-text"><b>{hud.gold}</b><em>Gold</em></span>
          </div>
          <div className="currency-chip diamond" title={`${meta.diamonds.toFixed(1)} diamonds banked · ${hud.ledger.diamonds.toFixed(1)} earned this run`}>
            <span className="chip-icon"><Icon name="gem" size={16} /></span>
            <span className="chip-text"><b>{Math.floor(meta.diamonds)}</b><em>Diamonds</em></span>
          </div>
          <div className="currency-chip folium" title={`${meta.folium.toFixed(1)} Folium Diamonds · ${hud.ledger.folium.toFixed(1)} earned this run`}>
            <span className="chip-icon"><Icon name="sparkles" size={16} /></span>
            <span className="chip-text"><b>{Math.floor(meta.folium)}</b><em>Folium</em></span>
          </div>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className={`hud-btn ${skillsReady ? 'has-ready' : ''}`}
            onClick={() => game.openPanel('skills')}
            title="Open the Oath Tree"
          >
            <Icon name="sparkles" size={16} />
            <span>Skills</span>
          </button>
          <button
            type="button"
            className={`hud-btn grave-btn ${graveReady ? 'ready' : ''}`}
            onClick={() => game.openPanel('graveyard')}
            title="Graveyard: prestige and Folium market"
          >
            <Icon name="landmark" size={16} />
            <span>Grave</span>
            <span className="hud-btn-sub">{meta.graveDiamonds}/3</span>
          </button>
          <button
            type="button"
            className="hud-btn icon-only"
            onClick={() => game.openPanel('settings')}
            aria-label="Settings"
            title="Settings"
          >
            <Icon name="settings" size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function BossBar() {
  const hud = useRunStore();
  if (!hud.finalPhase || hud.bossMaxHp <= 0) return null;
  const pct = Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100));
  return (
    <div className={`boss-bar ${hud.bossEnraged ? 'enraged' : ''}`}>
      <div className="boss-head">
        <span className="boss-title">{hud.bossTitle || 'Wave Boss'}</span>
        <span className="boss-name">{hud.bossName}</span>
        {hud.bossEnraged && (
          <span className="boss-enraged"><Icon name="flame" size={13} /> Enraged</span>
        )}
      </div>
      <div className="bar boss-hp">
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="boss-foot">
        <span>Boss HP {Math.ceil(hud.bossHp)} / {Math.ceil(hud.bossMaxHp)}</span>
        {hud.bossAbilityNotice && (
          <span key={hud.bossAbilityNotice} className="boss-notice">{hud.bossAbilityNotice}</span>
        )}
      </div>
    </div>
  );
}

export function WaveBanner() {
  const banner = useRunStore((s) => s.banner);
  if (!banner) return null;
  return (
    <div key={banner.key} className={`wave-banner tone-${banner.tone}`}>
      <div className="wb-kicker">{banner.kicker}</div>
      <div className="wb-title">{banner.title}</div>
      <div className="wb-sub">{banner.subtitle}</div>
    </div>
  );
}

export function MissionTracker() {
  const meta = useMetaStore();
  const missions = useMemo(() => getActiveMissions(meta, 3, { hideBlocked: true }), [meta]);
  if (missions.length === 0) return null;
  return (
    <aside className="mission-tracker" aria-label="Active mission oaths">
      <button type="button" className="mt-head" onClick={() => game.openPanel('skills')}>
        <span><Icon name="scrolltext" size={14} /> Active Oaths</span>
        <em>Oath Tree ›</em>
      </button>
      {missions.map((m) => {
        const pct = Math.max(0, Math.min(100, (m.current / m.target) * 100));
        const reward = m.done && m.prereqsMet
          ? 'Ready — claim it in the Oath Tree'
          : m.done
            ? 'Awaiting prerequisite oath'
            : m.mission.rewardText;
        return (
          <button
            type="button"
            key={m.node.id}
            className={`mt-item ${m.done ? 'done' : ''} ${m.prereqsMet ? '' : 'awaiting'}`}
            onClick={() => game.openPanel('skills')}
            title={`${m.mission.name}: ${m.mission.description}`}
          >
            <div className="mt-top">
              <span className="mt-name">{m.mission.name}</span>
              <span className="mt-count">{m.current}/{m.target}</span>
            </div>
            <div className="mt-desc">{m.mission.description}</div>
            <div className="bar mt-bar"><span style={{ width: `${pct}%` }} /></div>
            <div className="mt-reward">{m.done && m.prereqsMet ? <Icon name="check" size={12} /> : null}{reward}</div>
          </button>
        );
      })}
    </aside>
  );
}
