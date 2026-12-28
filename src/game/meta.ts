import { create } from 'zustand';
import type { MetaState, MetaStats, PackType } from './types';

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
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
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
