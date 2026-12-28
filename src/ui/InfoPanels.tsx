import { useMemo, useState } from 'react';
import { useMetaStore, useRunStore } from '../game/stores';
import { computePower } from '../game/derived';
import { BONUS_KEYS, formatBonusLine, type BonusKey } from '../game/types';
import { game } from '../game/engine/instance';
import { isSignedIn, signIn, signUp, signOut, isSupabaseConfigured } from '../game/cloudSave';
import { Panel } from './Panel';
import { Icon } from './Icon';

const SOURCE_LABELS: Record<string, string> = {
  time: 'Time survived',
  packs: 'Packs opened',
  army: 'Army-full conversions',
  collection: 'Card discoveries & milestones',
  discoveries: 'New enemy discoveries',
  waves: 'Wave clears',
  bosses: 'Boss defeats',
  loot: 'Enemy loot',
  kills: 'Enemy Folium drops',
  cards: 'Rare card Folium',
  relics: 'Relic duplicates',
  prestige: 'Prestige',
};

function fmtRunTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function fmtLongTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

interface BreakdownProps {
  title: string;
  icon: string;
  tone: string;
  total: string;
  sub: string;
  bySource: Record<string, number>;
}

function Breakdown({ title, icon, tone, total, sub, bySource }: BreakdownProps) {
  const rows = Object.entries(bySource).filter(([, v]) => v > 0.0001).sort((a, b) => b[1] - a[1]);
  return (
    <section className={`ledger-card tone-${tone}`}>
      <div className="ledger-card-head">
        <span className="ledger-icon"><Icon name={icon} size={20} /></span>
        <div>
          <div className="section-kicker">{title}</div>
          <b className="ledger-total">{total}</b>
          <em>{sub}</em>
        </div>
      </div>
      <div className="ledger-rows">
        {rows.length === 0 ? (
          <div className="ledger-empty">Nothing earned yet this run.</div>
        ) : (
          rows.map(([source, value]) => (
            <div key={source} className="ledger-row">
              <span>{SOURCE_LABELS[source] ?? source}</span>
              <b>+{value >= 10 ? Math.round(value) : Math.round(value * 10) / 10}</b>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function LedgerPanel() {
  const hud = useRunStore();
  const meta = useMetaStore();
  const power = useMemo(() => computePower(meta), [meta]);
  const run = hud.ledger;
  const activeBoons = useMemo(() => {
    const keys = BONUS_KEYS.filter((k) => k !== 'autoOpen' && Math.abs(power.bonuses[k]) > 0.0001);
    return { keys, autoOpen: power.autoOpen };
  }, [power]);

  const s = meta.stats;

  return (
    <Panel
      panel="ledger"
      title="Run Ledger"
      kicker={`${hud.waveLabel} · ${fmtRunTime(hud.elapsed)} on the field`}
      icon="scrolltext"
      accent="#e8bf7a"
    >
      <div className="ledger-grid">
        <Breakdown
          title="Diamonds earned"
          icon="gem"
          tone="diamond"
          total={run.diamonds.toFixed(1)}
          sub={`${Math.round(power.diamondMult * 100)}% multiplier this life`}
          bySource={run.diamondBySource}
        />
        <Breakdown
          title="Folium earned"
          icon="sparkles"
          tone="folium"
          total={run.folium.toFixed(1)}
          sub={`${Math.round(power.foliumMult * 100)}% multiplier this life`}
          bySource={run.foliumBySource}
        />
        <Breakdown
          title="Gold earned"
          icon="coins"
          tone="gold"
          total={String(Math.round(run.gold))}
          sub={`${hud.gold} in purse · ${hud.goldStartAllowance} start${hud.goldCarried > 0 ? ` + ${hud.goldCarried} grant` : ''}`}
          bySource={run.goldBySource}
        />
      </div>

      <div className="ledger-strip">
        <span><Icon name="package" size={14} /><em>Packs opened</em><b>{run.packs}</b></span>
        <span><Icon name="skull" size={14} /><em>Enemies defeated</em><b>{run.enemies}</b></span>
        <span><Icon name="crown" size={14} /><em>Bosses defeated</em><b>{run.bosses}</b></span>
        <span><Icon name="flag" size={14} /><em>Waves cleared</em><b>{run.waves}</b></span>
        <span><Icon name="store" size={14} /><em>Deal refreshes</em><b>{hud.refreshCount}</b></span>
        <span><Icon name="clock" size={14} /><em>Time on field</em><b>{fmtRunTime(hud.elapsed)}</b></span>
      </div>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">All active modifiers</div>
            <h3>Boons &amp; Build</h3>
          </div>
          <span className="small-count">{activeBoons.keys.length} active{activeBoons.autoOpen ? ' · Auto-open on' : ''}</span>
        </div>
        {activeBoons.keys.length === 0 && !activeBoons.autoOpen ? (
          <div className="empty-note">No permanent boons yet. Swear oaths in the Oath Tree, equip relics, and Prestige to build your power.</div>
        ) : (
          <div className="boon-grid">
            {activeBoons.autoOpen && (
              <span className="boon-chip special"><Icon name="package" size={12} /> Packs open automatically</span>
            )}
            {activeBoons.keys.map((key: BonusKey) => (
              <span key={key} className="boon-chip">
                <Icon name="sparkles" size={12} /> {formatBonusLine(key, power.bonuses[key])}
              </span>
            ))}
          </div>
        )}
        <div className="section-foot">
          Includes every sworn oath, Folium upgrade, equipped relic (scaled by relic power), resonance, and the Prestige blessing.
        </div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Saved forever in this browser</div>
            <h3>Lifetime Record</h3>
          </div>
          <span className="small-count">Prestige {meta.prestige} · {fmtLongTime(s.totalTimeSurvived)} defended</span>
        </div>
        <div className="lifetime-grid">
          <span><em>Packs opened</em><b>{s.totalPacksOpened}</b></span>
          <span><em>Enemies defeated</em><b>{s.totalEnemiesKilled}</b></span>
          <span><em>Bosses defeated</em><b>{s.totalBossesKilled}</b></span>
          <span><em>Waves cleared</em><b>{s.totalWavesCleared}</b></span>
          <span><em>Runs completed</em><b>{s.totalRunsCompleted}</b></span>
          <span><em>Runs started</em><b>{s.totalRunsPlayed}</b></span>
          <span><em>Relic Packs opened</em><b>{s.totalRelicsOpened}</b></span>
          <span><em>Prestiges</em><b>{s.totalPrestiges}</b></span>
          <span><em>Best overtime</em><b>{s.bestOvertime} waves</b></span>
          <span><em>Diamonds earned (all time)</em><b>{Math.floor(s.totalDiamondsEarned)}</b></span>
          <span><em>Folium earned (all time)</em><b>{Math.floor(s.totalFoliumEarned)}</b></span>
          <span><em>Gold earned (all time)</em><b>{Math.round(s.totalGoldEarned)}</b></span>
        </div>
      </section>
    </Panel>
  );
}

export function SettingsPanel() {
  const meta = useMetaStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const signedIn = isSignedIn();

  return (
    <Panel
      panel="settings"
      title="Settings"
      kicker="Sound, field guide, and save"
      icon="settings"
      accent="#a9b4d0"
    >
      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Audio</div>
            <h3>Sound</h3>
          </div>
        </div>
        <div className="toggle-list">
          <button
            type="button"
            className={`toggle-row ${meta.settings.sound ? 'on' : ''}`}
            role="switch"
            aria-checked={meta.settings.sound}
            onClick={() => game.setSoundEnabled(!meta.settings.sound)}
          >
            <span className="toggle-icon"><Icon name={meta.settings.sound ? 'volume' : 'volumeoff'} size={19} /></span>
            <span className="toggle-text"><b>Sound effects</b><em>Pack tosses, pack openings, hits, bosses, and fanfares.</em></span>
            <span className="switch"><i /></span>
          </button>
          <button
            type="button"
            className={`toggle-row ${meta.settings.music ? 'on' : ''}`}
            role="switch"
            aria-checked={meta.settings.music}
            onClick={() => game.setMusicEnabled(!meta.settings.music)}
          >
            <span className="toggle-icon"><Icon name="music" size={19} /></span>
            <span className="toggle-text"><b>Ambient music</b><em>A quiet procedural score that loops while you defend.</em></span>
            <span className="switch"><i /></span>
          </button>
        </div>
        <div className="section-foot">Audio starts on your first tap, as browsers require.</div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">The short version</div>
            <h3>Field Guide</h3>
          </div>
        </div>
        <div className="guide-grid">
          <div className="guide-item"><span><Icon name="package" size={17} /></span><b>Tap glowing packs</b><p>Tavern packs land on the field and wait for you. Tap a pack (or its “Open” tag) to reveal a troop. Unopened packs never expire.</p></div>
          <div className="guide-item"><span><Icon name="store" size={17} /></span><b>Spend gold in the Market</b><p>You start with your gold allowance. Buy packs, claim discounted deals, refresh offers, and buy temporary field upgrades.</p></div>
          <div className="guide-item"><span><Icon name="shield" size={17} /></span><b>Hold the town</b><p>Each wave lasts 60 seconds before its boss arrives. Clear the boss and every remaining enemy to add one diamond to the grave.</p></div>
          <div className="guide-item"><span><Icon name="sparkles" size={17} /></span><b>Swear oaths</b><p>Diamonds buy permanent nodes in the 216-node Oath Tree. Some nodes are missions that unlock themselves — starting gold, pack types, and new structures.</p></div>
          <div className="guide-item"><span><Icon name="landmark" size={17} /></span><b>Wake the graveyard</b><p>Three diamonds in one run open the Folium Market for good. Prestige resets your run, diamonds, and diamond-bought oaths. Folium, Folium boons, relics, cards, and discovered enemies stay, and future rewards grow.</p></div>
          <div className="guide-item"><span><Icon name="vault" size={17} /></span><b>Build with relics</b><p>Prestige I opens Relic Packs. They are stored in the Relics tab, grant 50 possible relics, and three from one category trigger a resonance.</p></div>
        </div>
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Account &amp; Cloud Save</div>
            <h3>Supabase</h3>
          </div>
        </div>
        {!isSupabaseConfigured() ? (
          <div className="save-box">
            <div className="save-line warn"><Icon name="info" size={15} /><span>Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</span></div>
          </div>
        ) : (
          <div className="save-box">
            {signedIn ? (
              <>
                <div className="save-line"><Icon name="check" size={15} /><span>Signed in. Progress syncs to the cloud.</span></div>
                <button type="button" className="action-btn" onClick={async () => { setBusy(true); await signOut(); setAuthMsg('Signed out.'); setBusy(false); }} disabled={busy}>Sign out</button>
              </>
            ) : (
              <>
                <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
                <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="action-btn" disabled={busy} onClick={async () => { setBusy(true); setAuthMsg(await signIn(email, password) ?? 'Signed in.'); setBusy(false); }}>Sign in</button>
                  <button type="button" className="action-btn" disabled={busy} onClick={async () => { setBusy(true); setAuthMsg(await signUp(email, password) ?? 'Account created. Check your email.'); setBusy(false); }}>Sign up</button>
                </div>
              </>
            )}
            {authMsg && <div className="save-line"><Icon name="info" size={15} /><span>{authMsg}</span></div>}
          </div>
        )}
      </section>

      <section className="shop-section">
        <div className="section-head">
          <div>
            <div className="section-kicker">Autosave</div>
            <h3>Your Progress</h3>
          </div>
        </div>
        <div className="save-box">
          <div className="save-line"><Icon name="check" size={15} /><span>Every oath, Folium upgrade, relic, card, and record saves automatically to this browser.</span></div>
          <div className="save-line warn"><Icon name="info" size={15} /><span>A run in progress (wave, army, gold, packs) lasts until the tab closes or you Prestige or start a new run. Permanent progress is always kept.</span></div>
        </div>
        {!confirmReset ? (
          <button type="button" className="btn ghost sm danger-btn" onClick={() => setConfirmReset(true)}>
            <Icon name="rotate" size={14} /> Reset all progress…
          </button>
        ) : (
          <div className="confirm-box compact">
            <h5><Icon name="trianglealert" size={16} /> Erase everything and start fresh?</h5>
            <p>This permanently deletes your diamonds, Folium, oaths, prestige level, relics, cards, and records from this browser. It cannot be undone.</p>
            <div className="confirm-actions">
              <button type="button" className="btn danger" onClick={() => game.resetAllProgress()}>
                <Icon name="rotate" size={14} /> Yes, erase everything
              </button>
              <button type="button" className="btn ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            </div>
          </div>
        )}
      </section>

      <div className="settings-foot">
        Tower Pack Defense · v1 · Built with Three.js and React. Best played in landscape or on desktop for the widest view of the field.
      </div>
    </Panel>
  );
}
