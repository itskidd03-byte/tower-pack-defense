import type { FoliumUpgradeDef } from '../types';

export const FOLIUM_UPGRADES: FoliumUpgradeDef[] = [
  {
    id: 'vault', name: 'More Shop Slots', icon: 'store',
    description: '+1 rotating deal slot in the Guild Market.',
    maxRank: 4, baseCost: 4, growth: 1.6, effectPerRank: { shopDeals: 1 },
  },
  {
    id: 'reliquary', name: 'More Relic Slots', icon: 'gem',
    description: '+1 relic you can equip at once.',
    maxRank: 4, baseCost: 5, growth: 1.7, effectPerRank: { relicSlots: 1 },
  },
  {
    id: 'haggler', name: 'Cheaper Shop Purchases', icon: 'coins',
    description: 'All Guild Market prices drop by 4% per rank.',
    maxRank: 5, baseCost: 3, growth: 1.55, effectPerRank: { shopDiscount: 0.04 },
  },
  {
    id: 'reserve', name: 'More Shop Gold', icon: 'backpack',
    description: '+2 starting gold allowance per rank.',
    maxRank: 5, baseCost: 4, growth: 1.55, effectPerRank: { goldStart: 2 },
  },
  {
    id: 'peddler', name: 'Better Shop Refreshes', icon: 'refresh',
    description: 'Deal discounts and rarity luck improve by 15% per rank.',
    maxRank: 5, baseCost: 4, growth: 1.6, effectPerRank: { refreshBonus: 0.15 },
  },
  {
    id: 'aurora', name: 'Higher Rarity Chances', icon: 'sparkles',
    description: '+8% rarity luck on every pack, per rank.',
    maxRank: 6, baseCost: 5, growth: 1.6, effectPerRank: { rarityBonus: 0.08 },
  },
  {
    id: 'mint', name: 'A Fuller Purse', icon: 'circle-dollar',
    description: '+1 starting gold allowance per rank.',
    maxRank: 8, baseCost: 4, growth: 1.55, effectPerRank: { goldStart: 1 },
  },
  {
    id: 'dividend', name: 'Diamond Dividend', icon: 'gem',
    description: '+10% diamonds from every source, per rank.',
    maxRank: 8, baseCost: 5, growth: 1.6, effectPerRank: { diamondGain: 0.1 },
  },
  {
    id: 'courier', name: 'Faster Pack Spawning', icon: 'package',
    description: 'All spawners work 8% faster, per rank.',
    maxRank: 8, baseCost: 4, growth: 1.55, effectPerRank: { spawnAll: 0.08 },
  },
  {
    id: 'bounty', name: 'Better Enemy Rewards', icon: 'swords',
    description: '+6% gold, +4% diamonds, and +4% Folium from all sources per rank.',
    maxRank: 6, baseCost: 4, growth: 1.6, effectPerRank: { goldGain: 0.06, diamondGain: 0.04, foliumGain: 0.04 },
  },
  {
    id: 'muster', name: 'Increased Troop Capacity', icon: 'users',
    description: '+2 army capacity per rank.',
    maxRank: 8, baseCost: 4, growth: 1.55, effectPerRank: { armyCap: 2 },
  },
  {
    id: 'trophy', name: 'Better Boss Rewards', icon: 'trophy',
    description: '+12% diamonds, Folium, and gold from bosses, per rank.',
    maxRank: 6, baseCost: 5, growth: 1.6, effectPerRank: { bossRewardBonus: 0.12 },
  },
  {
    id: 'antiquarian', name: 'Improved Relic Drops', icon: 'vault',
    description: '+10% relic rarity luck when opening Relic Packs, per rank.',
    maxRank: 5, baseCost: 3, growth: 1.55, effectPerRank: { relicDropBonus: 0.1 },
  },
  {
    id: 'blessing', name: 'Ancestral Blessing', icon: 'sun',
    description: '+5% troop damage and health per rank.',
    maxRank: 10, baseCost: 4, growth: 1.55, effectPerRank: { dmgAll: 0.05, hpAll: 0.05 },
  },
  {
    id: 'legacy', name: 'Improved Prestige Rewards', icon: 'landmark',
    description: '+15% Folium and diamonds from each Prestige, per rank.',
    maxRank: 5, baseCost: 6, growth: 1.7, effectPerRank: { prestigeRewardGain: 0.15 },
  },
];

export const FOLIUM_UPGRADE_BY_ID: Record<string, FoliumUpgradeDef> = Object.fromEntries(
  FOLIUM_UPGRADES.map((u) => [u.id, u]),
);

export function foliumUpgradeCost(def: FoliumUpgradeDef, nextRank: number): number {
  return Math.round(def.baseCost * Math.pow(def.growth, nextRank));
}
