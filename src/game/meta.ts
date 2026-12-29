import { create } from 'zustand';
import type { MetaState, MetaStats, PackType, RunLedger, RunUpgradeState, SavedRun, SavedRunPack, SavedRunSoldier, ShopDeal, TroopPackType } from './types';

export const SAVE_KEY = 'tower-pack-defense-save-v1';
export const SAVE_VERSION = 1;

function emptyPackCounts(): Record<PackType, number> {
  return { basic: 0, advanced: 0, magic: 0, elite: 0, relic: 0 };
}

export function defaultStats(): MetaStats {
  return {
    totalPacksOpened: 0,
    packsByType: emptyPackCounts(),
    totalEnemiesKilled: 0,
    totalBossesKilled: 0,
    totalWavesCleared: 0,
    totalRunsCompleted: 0,
    totalRunsPlayed: 0,
    totalDiamondsEarned: 0,
    totalFoliumEarned: 0,
    totalGoldEarned: 0,
    totalRelicsOpened: 0,
    totalPrestiges: 0,
    totalTimeSurvived: 0,
    bestOvertime: 0,
  };
}

const VALID_PACK_TYPES: PackType[] = ['basic', 'advanced', 'magic', 'elite', 'relic'];
const VALID_TROOP_PACKS: TroopPackType[] = ['basic', 'advanced', 'magic', 'elite'];

function safeNum(v: unknown, fallback = 0, min = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : fallback;
}

function safeBySource(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') {
    for (const [key, n] of Object.entries(v as Record<string, unknown>)) {
      if (typeof n === 'number' && Number.isFinite(n)) out[key] = Math.max(0, n);
    }
  }
  return out;
}

function normalizeLedger(raw: unknown): RunLedger {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<RunLedger>;
  return {
    diamonds: safeNum(r.diamonds),
    folium: safeNum(r.folium),
    gold: safeNum(r.gold),
    packs: safeNum(r.packs),
    enemies: safeNum(r.enemies),
    bosses: safeNum(r.bosses),
    waves: safeNum(r.waves),
    diamondBySource: safeBySource(r.diamondBySource),
    foliumBySource: safeBySource(r.foliumBySource),
    goldBySource: safeBySource(r.goldBySource),
  };
}

/** Validate a saved run in progress. Returns null when the data is missing or invalid. */
export function normalizeSavedRun(raw: unknown): SavedRun | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SavedRun>;
  if (r.v !== 1) return null;
  if (typeof r.waveIndex !== 'number' || !Number.isFinite(r.waveIndex) || r.waveIndex < 0) return null;
  const upgradesRaw = (r.upgrades && typeof r.upgrades === 'object' ? r.upgrades : {}) as Partial<RunUpgradeState>;
  const deals: ShopDeal[] = [];
  if (Array.isArray(r.deals)) {
    for (const d of r.deals) {
      if (!d || typeof d !== 'object') continue;
      const dd = d as Partial<ShopDeal>;
      if (typeof dd.id !== 'number' || !Number.isFinite(dd.id)) continue;
      if (typeof dd.packType !== 'string' || !VALID_PACK_TYPES.includes(dd.packType as PackType)) continue;
      deals.push({
        id: Math.max(0, Math.floor(dd.id)),
        kind: 'pack',
        packType: dd.packType as PackType,
        discount: Math.min(1, safeNum(dd.discount)),
        rarityBonus: safeNum(dd.rarityBonus),
        sold: Boolean(dd.sold),
      });
    }
  }
  const soldiers: SavedRunSoldier[] = [];
  if (Array.isArray(r.soldiers)) {
    for (const s of r.soldiers) {
      if (!s || typeof s !== 'object') continue;
      const ss = s as Partial<SavedRunSoldier>;
      if (typeof ss.troopId !== 'string' || !ss.troopId) continue;
      soldiers.push({ troopId: ss.troopId, hp: safeNum(ss.hp, 1, 1) });
    }
  }
  const packs: SavedRunPack[] = [];
  if (Array.isArray(r.packs)) {
    for (const p of r.packs) {
      if (!p || typeof p !== 'object') continue;
      const pp = p as Partial<SavedRunPack>;
      if (typeof pp.type === 'string' && VALID_TROOP_PACKS.includes(pp.type as TroopPackType)) {
        packs.push({ type: pp.type as TroopPackType });
      }
    }
  }
  return {
    v: 1,
    waveIndex: Math.floor(r.waveIndex),
    runComplete: Boolean(r.runComplete),
    elapsed: safeNum(r.elapsed),
    gold: safeNum(r.gold),
    goldStartAllowance: safeNum(r.goldStartAllowance, 3),
    goldCarried: safeNum(r.goldCarried),
    townHp: safeNum(r.townHp, 1, 1),
    townMaxHp: safeNum(r.townMaxHp, 1, 1),
    upgrades: {
      fortify: Math.floor(safeNum(upgradesRaw.fortify)),
      drill: Math.floor(safeNum(upgradesRaw.drill)),
      rations: Math.floor(safeNum(upgradesRaw.rations)),
    },
    deals,
    nextDealId: Math.max(1, Math.floor(safeNum(r.nextDealId, 1, 1))),
    refreshCount: Math.floor(safeNum(r.refreshCount)),
    ledger: normalizeLedger(r.ledger),
    soldiers: soldiers.slice(0, 80),
    packs: packs.slice(0, 40),
    nextTimeDiamondAt: safeNum(r.nextTimeDiamondAt),
    foliumKillAccum: safeNum(r.foliumKillAccum),
    goldLootAccum: safeNum(r.goldLootAccum),
    packsOpenedThisRun: Math.floor(safeNum(r.packsOpenedThisRun)),
    runRewardGold: Math.floor(safeNum(r.runRewardGold)),
  };
}

export function createDefaultMeta(): MetaState {
  return {
    version: SAVE_VERSION,
    diamonds: 0,
    folium: 0,
    prestige: 0,
    graveDiamonds: 0,
    foliumUnlocked: false,
    skillNodes: {},
    foliumUpgrades: {},
    runBonusGold: 0,
    ownedRelics: [],
    equippedRelics: [],
    relicPacks: 0,
    discoveredTroops: [],
    discoveredEnemies: [],
    stats: defaultStats(),
    settings: { sound: true, music: true },
    milestonesClaimed: [],
    activeRun: null,
  };
}

export function normalizeMeta(raw: unknown): MetaState {
  const base = createDefaultMeta();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<MetaState>;
  const stats = { ...defaultStats(), ...(r.stats ?? {}) };
  stats.packsByType = { ...emptyPackCounts(), ...((r.stats as Partial<MetaStats> | undefined)?.packsByType ?? {}) };
  return {
    ...base,
    ...r,
    version: SAVE_VERSION,
    diamonds: typeof r.diamonds === 'number' && Number.isFinite(r.diamonds) ? Math.max(0, r.diamonds) : 0,
    folium: typeof r.folium === 'number' && Number.isFinite(r.folium) ? Math.max(0, r.folium) : 0,
    prestige: Math.max(0, Math.floor(r.prestige ?? 0)),
    graveDiamonds: Math.min(3, Math.max(0, Math.floor(r.graveDiamonds ?? 0))),
    foliumUnlocked: Boolean(r.foliumUnlocked),
    skillNodes: r.skillNodes && typeof r.skillNodes === 'object' ? { ...r.skillNodes } : {},
    foliumUpgrades: r.foliumUpgrades && typeof r.foliumUpgrades === 'object' ? { ...r.foliumUpgrades } : {},
    runBonusGold: Math.max(0, Math.floor(r.runBonusGold ?? 0)),
    ownedRelics: Array.isArray(r.ownedRelics) ? [...new Set(r.ownedRelics)] : [],
    equippedRelics: Array.isArray(r.equippedRelics) ? [...new Set(r.equippedRelics)] : [],
    relicPacks: Math.max(0, Math.floor(r.relicPacks ?? 0)),
    discoveredTroops: Array.isArray(r.discoveredTroops) ? [...new Set(r.discoveredTroops)] : [],
    discoveredEnemies: Array.isArray(r.discoveredEnemies) ? [...new Set(r.discoveredEnemies)] : [],
    stats,
    settings: { ...base.settings, ...(r.settings ?? {}) },
    milestonesClaimed: Array.isArray(r.milestonesClaimed) ? [...r.milestonesClaimed] : [],
    activeRun: normalizeSavedRun(r.activeRun),
  };
}

export function loadMeta(): MetaState {
  if (typeof window === 'undefined') return createDefaultMeta();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultMeta();
    return normalizeMeta(JSON.parse(raw));
  } catch {
    return createDefaultMeta();
  }
}

let saveTimer: number | null = null;

export function saveMetaNow(meta: MetaState): void {
  if (typeof window === 'undefined') return;
  try {
    // savedAt lets cloud save tell which copy is newer.
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...meta, savedAt: Date.now() }));
  } catch {
    // Storage can be unavailable in private mode. The game keeps running in memory.
  }
}

function scheduleSave(meta: MetaState): void {
  if (typeof window === 'undefined') return;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    saveMetaNow(meta);
  }, 220);
}

export const useMetaStore = create<MetaState>()(() => loadMeta());

useMetaStore.subscribe((state) => {
  scheduleSave(state);
});

export function resetMeta(): void {
  useMetaStore.setState(createDefaultMeta(), true);
  saveMetaNow(useMetaStore.getState());
}
