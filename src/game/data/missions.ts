import type { MetaState, MissionDef } from '../types';

export const MISSIONS: MissionDef[] = [
  { id: 'open_basic_5', name: "A Squire's Duty", description: 'Open 5 Basic Packs.', target: 5, metric: 'packs_basic', rewardText: '+1 starting gold allowance' },
  { id: 'open_advanced_8', name: 'Vanguard Roll Call', description: 'Open 8 Advanced Packs.', target: 8, metric: 'packs_advanced', rewardText: '+1 starting gold allowance' },
  { id: 'open_magic_8', name: 'Temple Tithes', description: 'Open 8 Magic Packs.', target: 8, metric: 'packs_magic', rewardText: '+1 starting gold allowance' },
  { id: 'open_elite_6', name: "Crown's Muster", description: 'Open 6 Elite Packs.', target: 6, metric: 'packs_elite', rewardText: '+1 starting gold allowance' },
  { id: 'open_any_25', name: 'First Oath', description: 'Open 25 packs of any type.', target: 25, metric: 'packs_any', rewardText: '+1 starting gold allowance' },
  { id: 'open_any_50', name: "Quartermaster's Ledger", description: 'Open 50 packs of any type.', target: 50, metric: 'packs_any', rewardText: '+1 maximum pack on the field' },
  { id: 'kills_100', name: "Hunter's Trial", description: 'Defeat 100 enemies.', target: 100, metric: 'kills', rewardText: '+6% all troop damage' },
  { id: 'kills_200', name: 'Oath of the Slayer', description: 'Defeat 200 enemies.', target: 200, metric: 'kills', rewardText: '+10% all troop damage' },
  { id: 'bosses_3', name: "Giant's Bane", description: 'Defeat 3 wave bosses.', target: 3, metric: 'bosses', rewardText: '+20% boss rewards' },
  { id: 'bosses_6', name: 'Oath of Giants', description: 'Defeat 6 wave bosses.', target: 6, metric: 'bosses', rewardText: '+15% damage to bosses' },
  { id: 'waves_9', name: 'Oath of the Wall', description: 'Clear 9 waves.', target: 9, metric: 'waves', rewardText: '+15% town health' },
  { id: 'runs_3', name: "Stonewright's Oath", description: 'Complete 3 full runs.', target: 3, metric: 'runs', rewardText: '+15% town health' },
  { id: 'troops_12', name: "Collector's Oath", description: 'Discover 12 unique troop cards.', target: 12, metric: 'troops', rewardText: '+1 bonus diamond per pack opened' },
  { id: 'troops_18', name: 'Oath of the Collector', description: 'Discover 18 unique troop cards.', target: 18, metric: 'troops', rewardText: '+1 starting gold allowance and +1 starting Town Guard' },
  { id: 'relic_packs_6', name: "Curator's Oath", description: 'Open 6 Relic Packs.', target: 6, metric: 'relic_packs', rewardText: '+6% relic power and +1 relic slot' },
  { id: 'gold_80', name: 'Oath of Coin', description: 'Earn 80 gold from runs.', target: 80, metric: 'gold_earned', rewardText: '+1 run completion gold' },
  { id: 'folium_40', name: 'Oath of Eternity', description: 'Earn 40 Folium Diamonds.', target: 40, metric: 'folium_earned', rewardText: '+15% diamonds and +10% Folium' },
];

export const MISSION_BY_ID: Record<string, MissionDef> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

export function missionMetric(meta: MetaState, metric: MissionDef['metric']): number {
  switch (metric) {
    case 'packs_basic': return meta.stats.packsByType.basic;
    case 'packs_advanced': return meta.stats.packsByType.advanced;
    case 'packs_magic': return meta.stats.packsByType.magic;
    case 'packs_elite': return meta.stats.packsByType.elite;
    case 'packs_any': return meta.stats.totalPacksOpened;
    case 'kills': return meta.stats.totalEnemiesKilled;
    case 'bosses': return meta.stats.totalBossesKilled;
    case 'waves': return meta.stats.totalWavesCleared;
    case 'runs': return meta.stats.totalRunsCompleted;
    case 'troops': return meta.discoveredTroops.length;
    case 'relic_packs': return meta.stats.packsByType.relic;
    case 'gold_earned': return meta.stats.totalGoldEarned;
    case 'folium_earned': return meta.stats.totalFoliumEarned;
    case 'prestige': return meta.stats.totalPrestiges;
  }
}

export function missionProgress(meta: MetaState, missionId: string): { current: number; target: number; done: boolean; def: MissionDef } | null {
  const def = MISSION_BY_ID[missionId];
  if (!def) return null;
  const raw = missionMetric(meta, def.metric);
  return { current: Math.min(def.target, Math.floor(raw)), target: def.target, done: raw >= def.target, def };
}

export function missionIsComplete(meta: MetaState, missionId: string): boolean {
  const def = MISSION_BY_ID[missionId];
  if (!def) return false;
  return missionMetric(meta, def.metric) >= def.target;
}
