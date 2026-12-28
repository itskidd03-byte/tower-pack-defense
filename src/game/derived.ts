import {
  BONUS_KEYS,
  PACK_META,
  RARITY_META,
  type BonusKey,
  type BonusMap,
  type Bonuses,
  type MetaState,
  type PackType,
  type PlayerPower,
  type RelicDef,
  type TroopPackType,
} from './types';
import { FOLIUM_UPGRADE_BY_ID } from './data/folium';
import { TROOPS, troopUnlocked } from './data/troops';
import { RELIC_BY_ID, RELIC_CATEGORIES, RELIC_RESONANCE_THRESHOLD } from './data/relics';
import { SKILL_NODE_BY_ID } from './data/skills';

export function emptyBonuses(): Bonuses {
  return Object.fromEntries(BONUS_KEYS.map((k) => [k, 0])) as Bonuses;
}

export function addBonusMap(target: Bonuses, map: BonusMap, scale = 1): void {
  for (const key of Object.keys(map) as BonusKey[]) {
    const value = map[key];
    if (typeof value === 'number') target[key] += value * scale;
  }
}

export function ownedSkillCount(meta: MetaState): number {
  return Object.keys(meta.skillNodes).length;
}

export function resonanceCounts(equippedRelics: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of equippedRelics) {
    const def = RELIC_BY_ID[id];
    if (!def) continue;
    counts[def.category] = (counts[def.category] ?? 0) + 1;
  }
  return counts;
}

export function activeResonances(equippedRelics: string[]): string[] {
  const counts = resonanceCounts(equippedRelics);
  return Object.keys(counts).filter((cat) => counts[cat] >= RELIC_RESONANCE_THRESHOLD);
}

export function computePower(meta: MetaState): PlayerPower {
  const b = emptyBonuses();
  const unlockedPacks: TroopPackType[] = ['basic'];
  const unlockedTroops: string[] = [];
  let barracks = false;
  let temple = false;
  let garrison = false;

  // Permanent skill tree.
  for (const nodeId of Object.keys(meta.skillNodes)) {
    const node = SKILL_NODE_BY_ID[nodeId];
    if (!node) continue;
    addBonusMap(b, node.effects);
    if (node.unlockPack && node.unlockPack !== 'basic') {
      if (!unlockedPacks.includes(node.unlockPack)) unlockedPacks.push(node.unlockPack);
      if (node.unlockPack === 'advanced') barracks = true;
      if (node.unlockPack === 'magic') temple = true;
      if (node.unlockPack === 'elite') garrison = true;
    }
    if (node.unlockTroop && !unlockedTroops.includes(node.unlockTroop)) unlockedTroops.push(node.unlockTroop);
  }

  // Folium market upgrades.
  for (const [id, rank] of Object.entries(meta.foliumUpgrades)) {
    const def = FOLIUM_UPGRADE_BY_ID[id];
    if (!def) continue;
    addBonusMap(b, def.effectPerRank, Math.max(0, rank));
  }

  // Equipped relics: relic power scales their effects.
  const relicPowerBase = b.relicPower;
  const relicScale = 1 + relicPowerBase;
  const validEquipped = meta.equippedRelics.filter((id) => RELIC_BY_ID[id] && meta.ownedRelics.includes(id));
  for (const id of validEquipped) {
    const def = RELIC_BY_ID[id];
    for (const key of Object.keys(def.effects) as BonusKey[]) {
      const value = def.effects[key];
      if (typeof value !== 'number') continue;
      if (key === 'relicPower') b.relicPower += value;
      else b[key] += value * relicScale;
    }
  }

  // Relic resonance sets: three equipped relics of one category.
  const counts = resonanceCounts(validEquipped);
  for (const [cat, count] of Object.entries(counts)) {
    if (count >= RELIC_RESONANCE_THRESHOLD) {
      addBonusMap(b, RELIC_CATEGORIES[cat].resonance);
    }
  }

  // Prestige blessing. Every life leaves a little more power behind.
  const p = meta.prestige;
  b.dmgAll += 0.06 * p;
  b.hpAll += 0.06 * p;
  b.townHp += 0.04 * p;

  // Clamp and flag clean-up.
  b.autoOpen = b.autoOpen > 0 ? 1 : 0;
  b.packDiscount = Math.min(0.7, b.packDiscount);
  b.shopDiscount = Math.min(0.6, b.shopDiscount);
  b.townDR = Math.min(0.65, b.townDR);
  b.enemySlow = Math.min(0.45, Math.max(0, b.enemySlow));
  b.rarityBonus = Math.min(3, Math.max(0, b.rarityBonus));
  b.relicDropBonus = Math.min(3, Math.max(0, b.relicDropBonus));
  b.refreshBonus = Math.min(2, Math.max(0, b.refreshBonus));
  b.diamondGain = Math.max(-0.8, b.diamondGain);
  b.foliumGain = Math.max(-0.8, b.foliumGain);
  b.goldGain = Math.max(-0.8, b.goldGain);
  b.dmgAll = Math.max(-0.8, b.dmgAll);
  b.hpAll = Math.max(-0.8, b.hpAll);

  const startGoldAllowance = Math.max(1, 3 + Math.round(b.goldStart));
  const discount = Math.min(0.75, b.packDiscount + b.shopDiscount);
  const packCosts = Object.fromEntries(
    (Object.keys(PACK_META) as PackType[]).map((type) => {
      const base = PACK_META[type].cost;
      return [type, Math.max(1, Math.round(base * (1 - discount)))];
    }),
  ) as Record<PackType, number>;

  const relicVaultUnlocked = meta.prestige >= 1 || Boolean(meta.skillNodes['relics:1:0']);
  const diamondMult = Math.max(0.1, (1 + b.diamondGain + b.prestigeDiamondGain * p) * (1 + 0.2 * p));
  const foliumMult = Math.max(0.1, (1 + b.foliumGain + b.prestigeFoliumGain * p) * (1 + 0.15 * p));

  return {
    bonuses: b,
    startGoldAllowance,
    packCosts,
    unlockedPacks,
    relicVaultUnlocked,
    structures: { tavern: true, barracks, temple, garrison },
    unlockedTroops,
    armyCap: 14 + Math.max(0, Math.floor(b.armyCap)),
    maxPacks: 4 + Math.max(0, Math.floor(b.maxPacks)),
    relicSlots: 3 + Math.max(0, Math.floor(b.relicSlots)),
    shopDealSlots: 2 + Math.max(0, Math.floor(b.shopDeals)),
    townMaxHp: Math.round(520 * (1 + b.townHp)),
    autoOpen: b.autoOpen > 0,
    runCompleteGold: 3 + Math.round(b.runCompleteGold),
    diamondMult,
    foliumMult,
    enemyHpMult: 1 + 0.4 * p,
    enemyDmgMult: 1 + 0.28 * p,
    enemySpeedMult: 1 + Math.min(0.2, 0.025 * p),
    prestigeBlessDmg: 0.06 * p,
    prestigeBlessHp: 0.06 * p,
  };
}

export function rarityWeightsForPack(
  pack: TroopPackType,
  rarityBonus: number,
  availableRarities: string[],
): { rarity: keyof typeof RARITY_META; weight: number }[] {
  const meta = PACK_META[pack];
  const rarityBoost: Record<keyof typeof RARITY_META, number> = {
    common: 1,
    uncommon: 1 + rarityBonus * 0.5,
    rare: 1 + rarityBonus * 1.2,
    legendary: 1 + rarityBonus * 2,
    folium: 1 + rarityBonus * 2.4,
  };
  const rows = (Object.keys(meta.weights) as (keyof typeof RARITY_META)[])
    .filter((r) => availableRarities.includes(r) && meta.weights[r] > 0)
    .map((rarity) => ({ rarity, weight: meta.weights[rarity] * rarityBoost[rarity] }));
  return rows;
}

export function rollWeighted<T extends { weight: number }>(rows: T[], rng: () => number = Math.random): T {
  const total = rows.reduce((sum, r) => sum + r.weight, 0);
  let pick = rng() * total;
  for (const row of rows) {
    pick -= row.weight;
    if (pick <= 0) return row;
  }
  return rows[rows.length - 1];
}

export function relicRarityWeights(relicDropBonus: number): { rarity: keyof typeof RARITY_META; weight: number }[] {
  const base: Record<keyof typeof RARITY_META, number> = { common: 58, uncommon: 28, rare: 11, legendary: 3, folium: 0 };
  const boost: Record<keyof typeof RARITY_META, number> = {
    common: 1,
    uncommon: 1 + relicDropBonus * 0.45,
    rare: 1 + relicDropBonus * 1.1,
    legendary: 1 + relicDropBonus * 1.9,
    folium: 1,
  };
  return (Object.keys(base) as (keyof typeof RARITY_META)[])
    .filter((rarity) => base[rarity] > 0)
    .map((rarity) => ({
      rarity,
      weight: base[rarity] * boost[rarity],
    }));
}

/**
 * Real pull odds for a troop pack: the shared tier weights, minus tiers that
 * have no card in this pack, scaled back to 100%. Folium is always a tier
 * when the pack has any available card.
 */
export function troopPackOdds(packType: TroopPackType, unlockedTroops: string[]): { rarity: keyof typeof RARITY_META; pct: number }[] {
  const pool = TROOPS.filter((t) => t.pack === packType && troopUnlocked(t, unlockedTroops));
  const tiers = Array.from(new Set(pool.map((t) => t.rarity)));
  if (pool.length > 0) tiers.push('folium');
  const rows = rarityWeightsForPack(packType, 0, tiers);
  const total = rows.reduce((sum, r) => sum + r.weight, 0) || 1;
  return rows.map((r) => ({ rarity: r.rarity, pct: Math.round((r.weight / total) * 1000) / 10 }));
}

export function relicPowerPreview(def: RelicDef, meta: MetaState): { key: BonusKey; value: number; label: string }[] {
  // Shown raw inside collection cards; equipped effect may be larger with relicPower bonuses.
  return (Object.keys(def.effects) as BonusKey[]).map((key) => ({
    key,
    value: def.effects[key] ?? 0,
    label: key,
  }));
}

export function maxRelicRarityForDisplay(): string {
  return RARITY_META.legendary.label;
}
