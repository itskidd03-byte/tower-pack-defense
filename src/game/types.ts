export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary' | 'folium';
export type Role = 'Warrior' | 'Tank' | 'Ranged' | 'Heavy';
export type TroopPackType = 'basic' | 'advanced' | 'magic' | 'elite';
export type PackType = TroopPackType | 'relic';
export type PanelId =
  | 'shop'
  | 'army'
  | 'relics'
  | 'skills'
  | 'graveyard'
  | 'ledger'
  | 'settings';

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'legendary', 'folium'];
// The keys stay stable for old saves. The labels are the tiers shown to players:
// Common, Rare, Epic, Legendary, Folium.
export const RARITY_META: Record<Rarity, { label: string; color: string; glow: string; stars: number; weight: number }> = {
  common: { label: 'Common', color: '#b6bfcc', glow: 'rgba(182,191,204,.35)', stars: 1, weight: 1 },
  uncommon: { label: 'Rare', color: '#57b8f5', glow: 'rgba(87,184,245,.5)', stars: 2, weight: 1.22 },
  rare: { label: 'Epic', color: '#b57cff', glow: 'rgba(181,124,255,.55)', stars: 3, weight: 1.48 },
  legendary: { label: 'Legendary', color: '#ffc84a', glow: 'rgba(255,200,74,.65)', stars: 4, weight: 1.85 },
  folium: { label: 'Folium', color: '#f2a6ff', glow: 'rgba(242,166,255,.7)', stars: 5, weight: 2.35 },
};

/** Base pull odds for every troop pack: Common 44%, Rare 30%, Epic 16%, Legendary 6%, Folium 4%. */
export const TROOP_PACK_ODDS: Record<Rarity, number> = {
  common: 44,
  uncommon: 30,
  rare: 16,
  legendary: 6,
  folium: 4,
};

export const PACK_META: Record<
  PackType,
  {
    label: string;
    short: string;
    cost: number;
    tagline: string;
    color: string;
    glow: string;
    spawner?: string;
    structure?: string;
    baseInterval?: number;
    order: number;
    icon: string;
    weights: Record<Rarity, number>;
  }
> = {
  basic: {
    label: 'Basic Pack',
    short: 'Basic',
    cost: 2,
    tagline: 'Starter troops of Greyhaven.',
    color: '#d7a85b',
    glow: 'rgba(215,168,91,.55)',
    spawner: 'Tavern',
    structure: 'tavern',
    baseInterval: 15,
    order: 0,
    icon: 'shield',
    weights: { ...TROOP_PACK_ODDS },
  },
  advanced: {
    label: 'Advanced Pack',
    short: 'Advanced',
    cost: 4,
    tagline: 'Veteran fighters and heavy steel.',
    color: '#4e9fe0',
    glow: 'rgba(78,159,224,.55)',
    spawner: 'Barracks',
    structure: 'barracks',
    baseInterval: 30,
    order: 1,
    icon: 'swords',
    weights: { ...TROOP_PACK_ODDS },
  },
  magic: {
    label: 'Magic Pack',
    short: 'Magic',
    cost: 6,
    tagline: 'Arcane casters and living runes.',
    color: '#a176f2',
    glow: 'rgba(161,118,242,.6)',
    spawner: 'Temple',
    structure: 'temple',
    baseInterval: 40,
    order: 2,
    icon: 'sparkles',
    weights: { ...TROOP_PACK_ODDS },
  },
  elite: {
    label: 'Elite Pack',
    short: 'Elite',
    cost: 9,
    tagline: 'The crown’s mightiest champions.',
    color: '#f08a58',
    glow: 'rgba(240,138,88,.6)',
    spawner: 'Garrison',
    structure: 'garrison',
    baseInterval: 50,
    order: 3,
    icon: 'crown',
    weights: { ...TROOP_PACK_ODDS },
  },
  relic: {
    label: 'Relic Pack',
    short: 'Relic',
    cost: 7,
    tagline: 'A permanent relic for your vault.',
    color: '#5fd9c5',
    glow: 'rgba(95,217,197,.6)',
    order: 4,
    icon: 'gem',
    weights: { common: 58, uncommon: 28, rare: 11, legendary: 3, folium: 0 },
  },
};

export type BonusKey =
  | 'dmgAll'
  | 'dmgWarrior'
  | 'dmgTank'
  | 'dmgRanged'
  | 'dmgHeavy'
  | 'hpAll'
  | 'hpTank'
  | 'asAll'
  | 'asRanged'
  | 'rangeAll'
  | 'rangeRanged'
  | 'moveSpeed'
  | 'critChance'
  | 'critDamage'
  | 'splashBonus'
  | 'slowBonus'
  | 'healBonus'
  | 'armorAll'
  | 'troopRegen'
  | 'enemySlow'
  | 'armyCap'
  | 'townHp'
  | 'townDR'
  | 'townRegen'
  | 'startGuards'
  | 'goldStart'
  | 'goldGain'
  | 'runCompleteGold'
  | 'packDiscount'
  | 'shopDiscount'
  | 'refreshBonus'
  | 'diamondGain'
  | 'foliumGain'
  | 'packDiamondBonus'
  | 'waveGoldBonus'
  | 'bossDmg'
  | 'bossRewardBonus'
  | 'rarityBonus'
  | 'spawnAll'
  | 'spawnBasic'
  | 'spawnAdvanced'
  | 'spawnMagic'
  | 'spawnElite'
  | 'maxPacks'
  | 'autoOpen'
  | 'relicPower'
  | 'relicDropBonus'
  | 'relicSlots'
  | 'prestigeDiamondGain'
  | 'prestigeFoliumGain'
  | 'prestigeRewardGain'
  | 'shopDeals'
  | 'tapDamage'
  | 'tapRadius'
  | 'tapCooldown';

export const BONUS_KEYS: BonusKey[] = [
  'dmgAll',
  'dmgWarrior',
  'dmgTank',
  'dmgRanged',
  'dmgHeavy',
  'hpAll',
  'hpTank',
  'asAll',
  'asRanged',
  'rangeAll',
  'rangeRanged',
  'moveSpeed',
  'critChance',
  'critDamage',
  'splashBonus',
  'slowBonus',
  'healBonus',
  'armorAll',
  'troopRegen',
  'enemySlow',
  'armyCap',
  'townHp',
  'townDR',
  'townRegen',
  'startGuards',
  'goldStart',
  'goldGain',
  'runCompleteGold',
  'packDiscount',
  'shopDiscount',
  'refreshBonus',
  'diamondGain',
  'foliumGain',
  'packDiamondBonus',
  'waveGoldBonus',
  'bossDmg',
  'bossRewardBonus',
  'rarityBonus',
  'spawnAll',
  'spawnBasic',
  'spawnAdvanced',
  'spawnMagic',
  'spawnElite',
  'maxPacks',
  'autoOpen',
  'relicPower',
  'relicDropBonus',
  'relicSlots',
  'prestigeDiamondGain',
  'prestigeFoliumGain',
  'prestigeRewardGain',
  'shopDeals',
  'tapDamage',
  'tapRadius',
  'tapCooldown',
];

export type BonusMap = Partial<Record<BonusKey, number>>;
export type Bonuses = Record<BonusKey, number>;

export const BONUS_INFO: Record<BonusKey, { label: string; percent?: boolean; integer?: boolean; suffix?: string; invertGood?: boolean }> = {
  dmgAll: { label: 'Troop damage', percent: true },
  dmgWarrior: { label: 'Warrior damage', percent: true },
  dmgTank: { label: 'Tank damage', percent: true },
  dmgRanged: { label: 'Ranged damage', percent: true },
  dmgHeavy: { label: 'Heavy damage', percent: true },
  hpAll: { label: 'Troop health', percent: true },
  hpTank: { label: 'Tank health', percent: true },
  asAll: { label: 'Attack speed', percent: true },
  asRanged: { label: 'Ranged attack speed', percent: true },
  rangeAll: { label: 'Troop range', percent: true },
  rangeRanged: { label: 'Ranged range', percent: true },
  moveSpeed: { label: 'Army move speed', percent: true },
  critChance: { label: 'Critical chance', percent: true },
  critDamage: { label: 'Critical damage', percent: true },
  splashBonus: { label: 'Splash damage', percent: true },
  slowBonus: { label: 'Slow strength', percent: true },
  healBonus: { label: 'Healing power', percent: true },
  armorAll: { label: 'Troop armor', percent: true },
  troopRegen: { label: 'Troop regeneration / sec', percent: true },
  enemySlow: { label: 'Enemy movement speed', percent: true, invertGood: true },
  armyCap: { label: 'Army capacity', integer: true },
  townHp: { label: 'Town health', percent: true },
  townDR: { label: 'Town damage reduction', percent: true },
  townRegen: { label: 'Town repair / sec', integer: true, suffix: ' HP' },
  startGuards: { label: 'Starting Town Guards', integer: true },
  goldStart: { label: 'Starting gold allowance', integer: true },
  goldGain: { label: 'Gold earnings', percent: true },
  runCompleteGold: { label: 'Run completion gold', integer: true },
  packDiscount: { label: 'Pack discount', percent: true },
  shopDiscount: { label: 'Shop discount', percent: true },
  refreshBonus: { label: 'Shop refresh quality', percent: true },
  diamondGain: { label: 'Diamond earnings', percent: true },
  foliumGain: { label: 'Folium earnings', percent: true },
  packDiamondBonus: { label: 'Bonus diamonds per pack', integer: true },
  waveGoldBonus: { label: 'Bonus gold per wave', integer: true },
  bossDmg: { label: 'Damage to bosses', percent: true },
  bossRewardBonus: { label: 'Boss rewards', percent: true },
  rarityBonus: { label: 'Rarity luck', percent: true },
  spawnAll: { label: 'All pack spawn speed', percent: true },
  spawnBasic: { label: 'Tavern spawn speed', percent: true },
  spawnAdvanced: { label: 'Barracks spawn speed', percent: true },
  spawnMagic: { label: 'Temple spawn speed', percent: true },
  spawnElite: { label: 'Garrison spawn speed', percent: true },
  maxPacks: { label: 'Maximum packs on field', integer: true },
  autoOpen: { label: 'Auto-open packs', integer: true, suffix: ' enabled' },
  relicPower: { label: 'Relic effects', percent: true },
  relicDropBonus: { label: 'Relic rarity luck', percent: true },
  relicSlots: { label: 'Relic slots', integer: true },
  prestigeDiamondGain: { label: 'Diamonds per Prestige level', percent: true },
  prestigeFoliumGain: { label: 'Folium per Prestige level', percent: true },
  prestigeRewardGain: { label: 'Prestige payout', percent: true },
  shopDeals: { label: 'Shop deal slots', integer: true },
  tapDamage: { label: 'Tap damage', percent: true },
  tapRadius: { label: 'Tap radius', percent: true },
  tapCooldown: { label: 'Tap cooldown reduction', percent: true },
};

export function formatBonusValue(key: BonusKey, value: number): string {
  const info = BONUS_INFO[key];
  if (info.percent && !info.integer) {
    const pct = Math.round(value * 100);
    const sign = info.invertGood ? (pct >= 0 ? '+' : '') : pct >= 0 ? '+' : '';
    return `${sign}${pct}%`;
  }
  const rounded = Math.round(value * 10) / 10;
  if (info.suffix) {
    const sign = rounded >= 0 ? '+' : '';
    return `${sign}${rounded}${info.suffix}`;
  }
  return `${rounded >= 0 ? '+' : ''}${rounded}`;
}

export function formatBonusLine(key: BonusKey, value: number): string {
  const info = BONUS_INFO[key];
  if (key === 'autoOpen') return 'Packs open automatically after landing';
  if (info.invertGood) {
    const pct = Math.round(-value * 100);
    return `${pct}% slower enemy movement`;
  }
  return `${formatBonusValue(key, value)} ${info.label}`;
}

export interface TroopStats {
  hp: number;
  damage: number;
  range: number;
  attackSpeed: number;
  moveSpeed: number;
  armor: number;
  splashRadius?: number;
  splashPct?: number;
  critChance?: number;
  critDamage?: number;
  slowPct?: number;
  slowDuration?: number;
  burnDps?: number;
  burnDuration?: number;
  chainCount?: number;
  chainPct?: number;
  healPct?: number;
  healInterval?: number;
  healRadius?: number;
  executeThreshold?: number;
  executeBonus?: number;
  doubleChance?: number;
}

export type TroopAbilityType = 'splash' | 'slow' | 'burn' | 'chain' | 'heal' | 'execute' | 'double';

export interface TroopAbility {
  type: TroopAbilityType;
  name: string;
  description: string;
}

export interface TroopLook {
  archetype: 'humanoid' | 'golem';
  build?: 'slim' | 'normal' | 'bulky';
  scale?: number;
  primary: string;
  secondary: string;
  accent: string;
  skin?: string;
  hair?: string;
  metal?: string;
  head:
    | 'bare'
    | 'hood'
    | 'kettle'
    | 'knight'
    | 'horned'
    | 'crown'
    | 'wizard'
    | 'plume'
    | 'circlet'
    | 'paladin'
    | 'valkyrie'
    | 'lion'
    | 'dragon'
    | 'skull'
    | 'ogre';
  weapon:
    | 'sword'
    | 'axe'
    | 'dual_axe'
    | 'mace'
    | 'hammer'
    | 'maul'
    | 'bow'
    | 'crossbow'
    | 'staff'
    | 'ice_staff'
    | 'storm_staff'
    | 'orb'
    | 'halberd'
    | 'greatsword'
    | 'twin_sabers'
    | 'sun_sword'
    | 'chakram'
    | 'dragon_sword'
    | 'none';
  offhand?:
    | 'round_shield'
    | 'kite_shield'
    | 'tower_shield'
    | 'sun_shield'
    | 'lion_shield'
    | 'quiver'
    | 'none';
  cape?: boolean;
  capeColor?: string;
  wings?: boolean;
  halo?: boolean;
  glow?: string;
  banner?: boolean;
}

export interface TroopDef {
  id: string;
  name: string;
  title: string;
  role: Role;
  rarity: Rarity;
  pack: TroopPackType;
  stats: TroopStats;
  ability?: TroopAbility;
  lore: string;
  look: TroopLook;
  special?: boolean;
  /** Set on a Folium form: the id of the base troop it echoes. */
  foliumOf?: string;
}

export interface RelicCategory {
  id: string;
  label: string;
  icon: string;
  color: string;
  resonance: BonusMap;
  resonanceText: string;
}

export interface RelicDef {
  id: string;
  name: string;
  rarity: Rarity;
  category: string;
  icon: string;
  effects: BonusMap;
  lore: string;
}

export interface FoliumUpgradeDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  maxRank: number;
  baseCost: number;
  growth: number;
  effectPerRank: BonusMap;
  minPrestige?: number;
}

export interface SkillBranchDef {
  id: string;
  name: string;
  short: string;
  description: string;
  color: string;
  icon: string;
  index: number;
}

export interface SkillNodeDef {
  id: string;
  branch: string;
  lane: number;
  tier: number;
  name: string;
  description: string;
  icon: string;
  effects: BonusMap;
  costDiamonds: number;
  costFolium: number;
  requires: string[];
  requiresPrestige?: number;
  mission?: string;
  unlockPack?: TroopPackType;
  unlockTroop?: string;
  unlockStructure?: string;
  autoGrant?: boolean;
  x: number;
  y: number;
}

export interface MissionDef {
  id: string;
  name: string;
  description: string;
  target: number;
  metric: 'packs_basic' | 'packs_advanced' | 'packs_magic' | 'packs_elite' | 'packs_any' | 'kills' | 'bosses' | 'waves' | 'runs' | 'troops' | 'relic_packs' | 'gold_earned' | 'folium_earned' | 'prestige';
  rewardText: string;
}

export type DealKind = 'pack';

export interface ShopDeal {
  id: number;
  kind: DealKind;
  packType: PackType;
  discount: number;
  rarityBonus: number;
  sold: boolean;
}

export interface RunUpgradeState {
  fortify: number;
  drill: number;
  rations: number;
}

export interface RunLedger {
  diamonds: number;
  folium: number;
  gold: number;
  packs: number;
  enemies: number;
  bosses: number;
  waves: number;
  diamondBySource: Record<string, number>;
  foliumBySource: Record<string, number>;
  goldBySource: Record<string, number>;
}

export interface ArmyGroupHud {
  troopId: string;
  count: number;
  hpPct: number;
}

export interface SpawnerHud {
  unlocked: boolean;
  seconds: number;
  interval: number;
  progress: number;
}

export interface RunSummary {
  kind: 'complete' | 'defeat';
  prestige: number;
  wavesCleared: number;
  overtimeCleared: number;
  time: number;
  diamonds: number;
  folium: number;
  packsOpened: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  goldEarned: number;
  runRewardGold: number;
  graveDiamonds: number;
  graveActive: boolean;
  relicUnlocked: boolean;
}

export interface RunHud {
  active: boolean;
  waveLabel: string;
  waveTime: number;
  waveDuration: number;
  intermission: boolean;
  finalPhase: boolean;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  bossMaxHp: number;
  bossEnraged: boolean;
  townHp: number;
  townMaxHp: number;
  gold: number;
  goldStartAllowance: number;
  goldCarried: number;
  enemyCount: number;
  armyCount: number;
  armyCap: number;
  armyGroups: ArmyGroupHud[];
  maxPacks: number;
  packCounts: Record<TroopPackType, number>;
  totalPacks: number;
  spawners: Record<TroopPackType, SpawnerHud>;
  autoOpen: boolean;
  upgrades: RunUpgradeState;
  deals: ShopDeal[];
  refreshCount: number;
  ledger: RunLedger;
  elapsed: number;
  summary: RunSummary | null;
  banner: { kicker: string; title: string; subtitle: string; tone: string; key: number } | null;
  bossAbilityNotice: string;
}

export interface MetaSettings {
  sound: boolean;
  music: boolean;
}

export interface MetaStats {
  totalPacksOpened: number;
  packsByType: Record<PackType, number>;
  totalEnemiesKilled: number;
  totalBossesKilled: number;
  totalWavesCleared: number;
  totalRunsCompleted: number;
  totalRunsPlayed: number;
  totalDiamondsEarned: number;
  totalFoliumEarned: number;
  totalGoldEarned: number;
  totalRelicsOpened: number;
  totalPrestiges: number;
  totalTimeSurvived: number;
  bestOvertime: number;
}

export interface SavedRunSoldier {
  troopId: string;
  hp: number;
}

export interface SavedRunPack {
  type: TroopPackType;
}

/** Plain-data snapshot of a run in progress, saved inside MetaState so cloud save carries it. */
export interface SavedRun {
  v: 1;
  waveIndex: number;
  runComplete: boolean;
  elapsed: number;
  gold: number;
  goldStartAllowance: number;
  goldCarried: number;
  townHp: number;
  townMaxHp: number;
  upgrades: RunUpgradeState;
  deals: ShopDeal[];
  nextDealId: number;
  refreshCount: number;
  ledger: RunLedger;
  soldiers: SavedRunSoldier[];
  packs: SavedRunPack[];
  nextTimeDiamondAt: number;
  foliumKillAccum: number;
  goldLootAccum: number;
  packsOpenedThisRun: number;
  runRewardGold: number;
}

export interface MetaState {
  version: number;
  diamonds: number;
  folium: number;
  prestige: number;
  graveDiamonds: number;
  foliumUnlocked: boolean;
  skillNodes: Record<string, true>;
  foliumUpgrades: Record<string, number>;
  runBonusGold: number;
  ownedRelics: string[];
  equippedRelics: string[];
  relicPacks: number;
  discoveredTroops: string[];
  /** Enemy forms met so far: enemy ids and `folium:<id>` for Folium forms. */
  discoveredEnemies: string[];
  stats: MetaStats;
  settings: MetaSettings;
  milestonesClaimed: string[];
  /** Run in progress, restored after a reload. Null when no run is active. */
  activeRun?: SavedRun | null;
}

export interface PlayerPower {
  bonuses: Bonuses;
  startGoldAllowance: number;
  packCosts: Record<PackType, number>;
  unlockedPacks: TroopPackType[];
  relicVaultUnlocked: boolean;
  structures: Record<'tavern' | 'barracks' | 'temple' | 'garrison', boolean>;
  unlockedTroops: string[];
  armyCap: number;
  maxPacks: number;
  relicSlots: number;
  shopDealSlots: number;
  townMaxHp: number;
  autoOpen: boolean;
  runCompleteGold: number;
  diamondMult: number;
  foliumMult: number;
  enemyHpMult: number;
  enemyDmgMult: number;
  enemySpeedMult: number;
  prestigeBlessDmg: number;
  prestigeBlessHp: number;
}

export interface RevealTroopState {
  kind: 'troop';
  troopId: string;
  packType: TroopPackType;
  isNew: boolean;
  converted: boolean;
  convertedDiamonds: number;
  packDiamonds: number;
  folium: number;
}

export interface RevealRelicState {
  kind: 'relic';
  relicId: string;
  isNew: boolean;
  dupeFolium: number;
  canEquipNow: boolean;
}

export type RevealState = RevealTroopState | RevealRelicState;

export interface PrestigeResult {
  newPrestige: number;
  foliumGained: number;
  diamondsGained: number;
  relicPacksUnlocked: boolean;
  diamondMult: number;
  foliumMult: number;
  enemyHpMult: number;
}

export interface ToastItem {
  id: number;
  title: string;
  message: string;
  tone: 'info' | 'gold' | 'diamond' | 'folium' | 'epic' | 'danger' | 'mission' | 'pack';
  icon?: string;
}

export interface MissionPopup {
  nodeId: string;
  nodeName: string;
  missionName: string;
  rewardText: string;
  branchName: string;
  color: string;
}
