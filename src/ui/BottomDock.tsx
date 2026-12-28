import { useMemo } from 'react';
import { PACK_META, type TroopPackType } from '../game/types';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower } from '../game/derived';
import { game } from '../game/engine/instance';
import { Icon } from './Icon';

const PACK_ORDER: TroopPackType[] = ['basic', 'advanced', 'magic', 'elite'];

const LOCK_HINT: Record<TroopPackType, string> = {
  basic: '',
  advanced: 'Skills › Vanguard Charter',
  magic: 'Skills › Temple Charter',
  elite: 'Skills › Garrison Charter',
};

export function BottomDock() {
  const hud = useRunStore();
  const meta = useMetaStore();

  const shopReady = useMemo(() => {
    const power = computePower(meta);
    let n = 0;
    for (const d of hud.deals) {
      if (d.sold) continue;
      const price = d.packType === 'relic'
        ? Math.max(1, Math.round(power.packCosts.relic * (1 - d.discount)))
        : Math.max(1, Math.round(power.packCosts[d.packType] * (1 - d.discount)));
      if (price <= hud.gold && (d.packType === 'relic' || power.unlockedPacks.includes(d.packType))) n += 1;
    }
    return n;
  }, [meta, hud.deals, hud.gold]);

  return (
    <div className="bottom-ui">
      <div className="pack-dock" role="group" aria-label="Pack spawners">
        {PACK_ORDER.map((type) => {
          const pm = PACK_META[type];
          const sp = hud.spawners[type];
          const count = hud.packCounts[type];
          const locked = !sp.unlocked;
          const seconds = Math.ceil(sp.seconds);
          const sub = locked
            ? LOCK_HINT[type]
            : count > 0
              ? 'Tap pack on field, or open now'
              : `${pm.spawner} · next in ${seconds}s`;
          return (
            <button
              type="button"
              key={type}
              className={`pack-chip pack-chip-${type} ${locked ? 'locked' : ''} ${count > 0 ? 'ready' : ''}`}
              disabled={locked || count === 0}
              onClick={() => game.openNextPack(type)}
              title={locked ? `${pm.label} is locked. ${LOCK_HINT[type]}` : count > 0 ? `Open a ${pm.label}` : `Next ${pm.label} in ${seconds}s`}
            >
              <span className="pc-icon">
                <Icon name={locked ? 'lock' : pm.icon} size={17} />
              </span>
              <span className="pc-body">
                <span className="pc-line">
                  <b>{pm.short}</b>
                  {locked ? (
                    <em>Locked</em>
                  ) : count > 0 ? (
                    <em className="pc-open">Open {count}</em>
                  ) : (
                    <em>{seconds}s</em>
                  )}
                </span>
                <span className="pc-sub">{sub}</span>
                {!locked && (
                  <span className="bar pc-bar">
                    <span style={{ width: `${count > 0 ? 100 : Math.round(sp.progress * 100)}%` }} />
                  </span>
                )}
              </span>
              {count > 0 && <span className="pc-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <nav className="bottom-nav" aria-label="Main menu">
        <button type="button" onClick={() => game.openPanel('shop')} title="Guild Market">
          <span className="nav-icon"><Icon name="store" size={19} />{shopReady > 0 && <i className="nav-badge">{shopReady}</i>}</span>
          <span className="nav-label">Market</span>
        </button>
        <button type="button" onClick={() => game.openPanel('army')} title="Army and collection">
          <span className="nav-icon"><Icon name="users" size={19} /></span>
          <span className="nav-label">Army</span>
          <em className="nav-sub">{hud.armyCount}/{hud.armyCap}</em>
        </button>
        <button type="button" onClick={() => game.openPanel('relics')} title="Relic Vault">
          <span className="nav-icon">
            <Icon name="vault" size={19} />
            {meta.relicPacks > 0 && <i className="nav-badge">{meta.relicPacks}</i>}
          </span>
          <span className="nav-label">Relics</span>
          <em className="nav-sub">{meta.ownedRelics.length}/50</em>
        </button>
        <button type="button" onClick={() => game.openPanel('ledger')} title="Run ledger and boons">
          <span className="nav-icon"><Icon name="scrolltext" size={19} /></span>
          <span className="nav-label">Ledger</span>
        </button>
      </nav>
    </div>
  );
}
