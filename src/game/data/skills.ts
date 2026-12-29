import type { BonusKey, BonusMap, SkillBranchDef, SkillNodeDef, TroopPackType } from '../types';

const ROMAN_SUFFIX = ['', 'II', 'III', 'IV', 'V', 'VI'];

export const SKILL_BRANCHES: SkillBranchDef[] = [
  { id: 'basic', name: "Footman's Oath", short: 'Footman', description: 'Basic training, Squire missions, and the first defenders of Greyhaven.', color: '#e6b566', icon: 'shield', index: 0 },
  { id: 'advanced', name: 'Vanguard', short: 'Vanguard', description: 'Build the Barracks and sharpen Advanced Pack veterans.', color: '#5c9fe6', icon: 'swords', index: 1 },
  { id: 'magic', name: 'Arcana', short: 'Arcana', description: 'Raise the Temple and empower Magic Pack casters.', color: '#a67cf2', icon: 'sparkles', index: 2 },
  { id: 'elite', name: "Crown's Chosen", short: 'Crown', description: 'Build the Garrison and command the strongest cards in the realm.', color: '#f08a58', icon: 'crown', index: 3 },
  { id: 'packs', name: 'Packbound', short: 'Packs', description: 'Faster spawners, more packs on the field, and richer pack rewards.', color: '#e7a84b', icon: 'package', index: 4 },
  { id: 'gold', name: 'Mint & Market', short: 'Market', description: 'Starting gold, discounts, and gold earned on every run.', color: '#f0c75e', icon: 'coins', index: 5 },
  { id: 'combat', name: 'Art of War', short: 'Combat', description: 'Global damage, speed, and critical strikes for every soldier.', color: '#e06464', icon: 'crosshair', index: 6 },
  { id: 'town', name: 'Aegis of Stone', short: 'Town', description: 'Town health, repairs, and damage reduction for the walls.', color: '#72b7ae', icon: 'castle', index: 7 },
  { id: 'boss', name: 'Giant Slayer', short: 'Bosses', description: 'Break wave bosses faster and earn greater boss rewards.', color: '#b879e0', icon: 'skull', index: 8 },
  { id: 'relics', name: 'Relic Vault', short: 'Relics', description: 'Unlocked at Prestige I. Rare relics and stronger relic effects.', color: '#5fd9c5', icon: 'vault', index: 9 },
  { id: 'prestige', name: 'Eternal Grave', short: 'Prestige', description: 'Multiply diamond and Folium income with every life lived.', color: '#cf8be8', icon: 'landmark', index: 10 },
  { id: 'oaths', name: 'Oathbound', short: 'Oaths', description: 'Great deeds unlock permanent boons of gold, steel, and legacy.', color: '#f2d184', icon: 'scrolltext', index: 11 },
  { id: 'tap', name: "Commander's Hand", short: 'Hand', description: 'Strike the field yourself. Tap enemies to deal direct damage.', color: '#f08a58', icon: 'mousepointerclick', index: 12 },
];

interface TierExtra {
  name?: string;
  desc?: string;
  icon?: string;
  effects?: BonusMap;
  costOverride?: number;
  costMult?: number;
  costFolium?: number;
  mission?: string;
  unlockPack?: TroopPackType;
  unlockTroop?: string;
  unlockStructure?: string;
  autoGrant?: boolean;
}

interface LaneDef {
  key: string;
  name: string;
  desc: string;
  icon: string;
  names?: [string, string, string, string, string, string];
  effects: BonusMap[];
  extra?: Partial<Record<number, TierExtra>>;
}

interface BranchSpec {
  def: SkillBranchDef;
  costMult: number;
  rootRequires: string[];
  rootRequiresPrestige?: number;
  apexRequiresLeft?: boolean;
  lanes: [LaneDef, LaneDef, LaneDef];
}

function r3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function line(key: BonusKey, start: number, step: number): BonusMap[] {
  return Array.from({ length: 6 }, (_, i) => ({ [key]: r3(start + step * i) }) as BonusMap);
}

function mix(...sets: BonusMap[][]): BonusMap[] {
  return sets[0].map((_, i) => Object.assign({}, ...sets.map((s) => s[i])) as BonusMap);
}

function lane(key: string, name: string, desc: string, icon: string, effects: BonusMap[], extra?: Partial<Record<number, TierExtra>>, names?: LaneDef['names']): LaneDef {
  return { key, name, desc, icon, effects, extra, names };
}

const BRANCH_SPECS: BranchSpec[] = [
  // ───────────────────────── 1. FOOTMAN'S OATH ─────────────────────────
  {
    def: SKILL_BRANCHES[0],
    costMult: 1,
    rootRequires: [],
    lanes: [
      lane('shieldwall', 'Shieldwall Discipline', 'Hardened stances keep the front line standing.', 'shield',
        mix(line('hpAll', 0.04, 0.04), line('armorAll', 0.01, 0.01))),
      lane('squire', "Squire's Edge", 'Squire training sharpens every blade and every oath.', 'sword',
        [
          { dmgWarrior: 0.08 },
          { rangeAll: 0.08 },
          { dmgWarrior: 0.1, asAll: 0.04 },
          { hpAll: 0.08, dmgWarrior: 0.08 },
          { dmgWarrior: 0.14, critChance: 0.02 },
          { dmgAll: 0.08, startGuards: 1 },
        ],
        {
          0: { name: 'Squire Damage', desc: 'The first lesson of the yard: strike true.', icon: 'sword' },
          1: { name: 'Squire Range', desc: 'The second lesson: reach farther than the dark. Complete the Squire mission to swear this oath and raise your starting gold.', mission: 'open_basic_5', effects: { goldStart: 1 }, icon: 'target' },
          2: { name: 'Squire Formation', desc: 'Squires hold one line, shield beside shield.' },
          3: { name: 'Veteran Squires', desc: 'What began as a lesson becomes a habit.' },
          4: { name: 'Squire Champion', desc: 'One squire can turn a skirmish.' },
          5: { name: 'Oathsworn Squires', desc: 'The Squire’s oath is sworn for life. The town sends a guard to march at their side.' },
        },
      ),
      lane('arsenal', "Squire's Arsenal", 'Quicker hands and lighter feet for every recruit.', 'swords',
        mix(line('asAll', 0.03, 0.03), line('moveSpeed', 0.02, 0.02), line('dmgWarrior', 0.02, 0.02))),
    ],
  },
  // ───────────────────────── 2. VANGUARD ─────────────────────────
  {
    def: SKILL_BRANCHES[1],
    costMult: 1.15,
    rootRequires: ['basic:1:2'],
    lanes: [
      lane('plate', "Veteran's Plate", 'Veterans wear their experience as armor.', 'shield',
        mix(line('hpAll', 0.03, 0.03), line('armorAll', 0.01, 0.01)),
        { 2: { mission: 'open_advanced_8', effects: { goldStart: 1 } } }),
      lane('vanguard', 'Vanguard Command', 'Build the Barracks and drill Greyhaven’s veterans.', 'flag',
        [
          { dmgAll: 0.04 },
          { dmgWarrior: 0.08 },
          { hpAll: 0.08, dmgWarrior: 0.06 },
          { rangeAll: 0.06, asAll: 0.05 },
          { dmgAll: 0.08, hpAll: 0.06 },
          { asAll: 0.08, startGuards: 1 },
        ],
        {
          0: { name: 'Barracks Charter', desc: 'Construct the Barracks. It tosses an Advanced Pack every 30 seconds and unlocks Advanced Packs in the Guild Market.', icon: 'landmark', costOverride: 10, unlockPack: 'advanced', unlockStructure: 'barracks' },
          1: { name: 'Vanguard Drill', desc: 'Veterans learn to move before the horn finishes sounding.' },
          2: { name: 'Shield Brothers', desc: 'No veteran stands alone.' },
          3: { name: 'Combined Arms', desc: 'Shield, axe, and hammer in one rhythm.' },
          4: { name: "Wardancer's Step", desc: 'Unlock the Wardancer card in Advanced Packs. Her chakrams ricochet across the enemy line.', unlockTroop: 'wardancer', icon: 'orbit' },
          5: { name: 'Vanguard Apex', desc: 'The vanguard becomes the standard every other soldier follows.' },
        },
        ['Barracks Charter', 'Vanguard Drill', 'Shield Brothers', 'Combined Arms', "Wardancer's Step", 'Vanguard Apex'],
      ),
      lane('reaver', "Reaver's Fury", 'Advanced steel bites deeper.', 'axe',
        mix(line('dmgWarrior', 0.04, 0.04), line('dmgHeavy', 0.03, 0.03))),
    ],
  },
  // ───────────────────────── 3. ARCANA ─────────────────────────
  {
    def: SKILL_BRANCHES[2],
    costMult: 1.28,
    rootRequires: ['advanced:1:2'],
    lanes: [
      lane('ward', 'Arcane Ward', 'Wards of woven light protect the walls and the wounded.', 'shield',
        mix(line('townHp', 0.03, 0.03), line('hpAll', 0.02, 0.02))),
      lane('liturgy', 'Temple Liturgy', 'Raise the Temple and weave the arcane into every volley.', 'sparkles',
        [
          { dmgAll: 0.03, rangeAll: 0.03 },
          { dmgRanged: 0.08, slowBonus: 0.06 },
          { dmgRanged: 0.1, asRanged: 0.04 },
          { healBonus: 0.12, hpAll: 0.05 },
          { dmgAll: 0.08, rangeAll: 0.05 },
          { rangeAll: 0.08, dmgAll: 0.06 },
        ],
        {
          0: { name: 'Temple Charter', desc: 'Construct the Temple. It tosses a Magic Pack every 40 seconds and unlocks Magic Packs in the Guild Market.', icon: 'landmark', costOverride: 18, unlockPack: 'magic', unlockStructure: 'temple' },
          1: { name: "Acolyte's Focus", desc: 'Every spell finds its mark a little sooner.' },
          2: { name: 'Elemental Harmony', desc: 'Fire and frost learn to share a battlefield.' },
          3: { name: 'Sanctuary Light', desc: 'The Temple’s light mends what the line breaks.' },
          4: { name: "Spellblade's Vigil", desc: 'Unlock the Spellblade card in Magic Packs. His runed cuts splash and slow.', unlockTroop: 'spellblade', icon: 'sword' },
          5: { name: 'Arcana Ascendant', desc: 'The Temple becomes a beacon visible from every wall.' },
        },
        ['Temple Charter', "Acolyte's Focus", 'Elemental Harmony', 'Sanctuary Light', "Spellblade's Vigil", 'Arcana Ascendant'],
      ),
      lane('mastery', 'Elemental Mastery', 'Fire, frost, and storm answer faster.', 'flame',
        mix(line('dmgRanged', 0.05, 0.05), line('splashBonus', 0.04, 0.04), line('rangeAll', 0.01, 0.01)),
        { 2: { mission: 'open_magic_8', effects: { goldStart: 1 } } }),
    ],
  },
  // ───────────────────────── 4. CROWN'S CHOSEN ─────────────────────────
  {
    def: SKILL_BRANCHES[3],
    costMult: 1.45,
    rootRequires: ['magic:1:2'],
    lanes: [
      lane('kingsguard', 'Kingsguard Oath', 'The chosen guard the crown and the wall.', 'shield',
        mix(line('hpAll', 0.04, 0.04), line('dmgTank', 0.05, 0.05)),
        { 2: { mission: 'open_elite_6', effects: { goldStart: 1 } } }),
      lane('command', 'Elite Command', 'Raise the Garrison and command the crown’s chosen.', 'crown',
        [
          { dmgAll: 0.05, hpAll: 0.04 },
          { dmgAll: 0.07, critChance: 0.02 },
          { asAll: 0.05, dmgAll: 0.04 },
          { dmgAll: 0.08, hpAll: 0.06 },
          { dmgAll: 0.09, hpAll: 0.05 },
          { dmgAll: 0.12, critDamage: 0.25, startGuards: 1 },
        ],
        {
          0: { name: 'Garrison Charter', desc: 'Construct the Garrison. It tosses an Elite Pack every 50 seconds and unlocks Elite Packs in the Guild Market.', icon: 'landmark', costOverride: 30, unlockPack: 'elite', unlockStructure: 'garrison' },
          1: { name: "Champion's Drill", desc: 'Champions train where the walls are thinnest.' },
          2: { name: "Warden's Oath", desc: 'Great power is sworn to the defense of others.' },
          3: { name: 'Royal Tactics', desc: 'Elite squads cover every gate at once.' },
          4: { name: "Titan's Forge", desc: 'Unlock the Siege Titan card in Elite Packs. A walking mountain with a hammer.', unlockTroop: 'siege_titan', icon: 'hammer' },
          5: { name: 'Crown Ascendant', desc: 'The chosen of the crown become legends in their own right.' },
        },
        ['Garrison Charter', "Champion's Drill", "Warden's Oath", 'Royal Tactics', "Titan's Forge", 'Crown Ascendant'],
      ),
      lane('arsenal', "Crown's Arsenal", 'Legendary weapons find legendary hands.', 'swords',
        mix(line('dmgHeavy', 0.05, 0.05), line('dmgRanged', 0.03, 0.03))),
    ],
  },
  // ───────────────────────── 5. PACKBOUND ─────────────────────────
  {
    def: SKILL_BRANCHES[4],
    costMult: 1,
    rootRequires: [],
    lanes: [
      lane('caravan', 'Caravan Routes', 'Every road into Greyhaven carries a little more.', 'compass',
        mix(line('spawnAll', 0.02, 0.02), line('spawnBasic', 0.06, 0.06)),
        { 3: { mission: 'troops_12', effects: { packDiamondBonus: 1 } } }),
      lane('herald', "Herald's Call", 'Call packs to the field faster and hold more at once.', 'package',
        [
          { spawnAll: 0.05 },
          { maxPacks: 1 },
          { packDiamondBonus: 1 },
          { autoOpen: 1 },
          { spawnAll: 0.08, rarityBonus: 0.03 },
          { maxPacks: 1, packDiamondBonus: 1, spawnAll: 0.08 },
        ],
        {
          0: { name: "Herald's Call", desc: 'An old bell and a loud voice. All spawners work 5% faster.', costOverride: 4 },
          1: { name: 'Pack Cache', desc: 'A wider landing rack lets 1 more pack wait on the field.' },
          2: { name: "Quartermaster's Ledger", desc: 'Open 50 packs. The ledger earns you +1 bonus diamond per pack and one more field slot.', mission: 'open_any_50', effects: { maxPacks: 1 } },
          3: { name: "Steward's Hands", desc: 'A trusty steward opens landed packs for you after a short delay. You still get every reward.', costOverride: 44, icon: 'hand' },
          4: { name: 'Guild Contracts', desc: 'The pack guilds compete to supply Greyhaven.' },
          5: { name: 'Endless Caravans', desc: 'The roads never sleep. Neither does your supply.' },
        },
        ["Herald's Call", 'Pack Cache', "Quartermaster's Ledger", "Steward's Hands", 'Guild Contracts', 'Endless Caravans'],
      ),
      lane('fortune', "Fortune's Favor", 'Better odds for rarer cards in every pack.', 'dices',
        line('rarityBonus', 0.015, 0.015),
        { 4: { effects: { packDiamondBonus: 1 } } }),
    ],
  },
  // ───────────────────────── 6. MINT & MARKET ─────────────────────────
  {
    def: SKILL_BRANCHES[5],
    costMult: 1.05,
    rootRequires: ['basic:1:0'],
    lanes: [
      lane('bargain', 'Bargain Hunter', 'A sharp eye and a sharper tongue cut prices.', 'scale',
        mix(line('packDiscount', 0.02, 0.02), line('shopDiscount', 0.02, 0.02), line('refreshBonus', 0.02, 0.02))),
      lane('mint', 'Royal Mint', 'Turn every victory into a fuller purse.', 'coins',
        [
          { goldGain: 0.06 },
          { runCompleteGold: 1 },
          { goldGain: 0.08, packDiscount: 0.03 },
          { runCompleteGold: 1, goldGain: 0.08 },
          { shopDeals: 1, shopDiscount: 0.03 },
          { goldGain: 0.15, runCompleteGold: 2 },
        ],
        {
          0: { name: 'Coin Runner', desc: 'A fast purse and a faster pair of boots.', costOverride: 4 },
          1: { name: 'Market Rights', desc: 'Every completed run carries home 1 more gold.' },
          2: { name: 'Royal Mint', desc: 'The crown stamps coin faster than the town can spend it.' },
          3: { name: 'Merchant Princes', desc: 'Trade routes pay for the walls ten times over.' },
          4: { name: 'Golden Ledger', desc: 'Unlocks 1 extra rotating shop deal and lowers market prices.' },
          5: { name: 'Endless Treasury', desc: 'Greyhaven’s vaults seem to deepen on their own.' },
        },
        ['Coin Runner', 'Market Rights', 'Royal Mint', 'Merchant Princes', 'Golden Ledger', 'Endless Treasury'],
      ),
      lane('tithes', 'Caravan Tithes', 'Tolls and taxes fill the war chest.', 'coins',
        line('goldGain', 0.05, 0.05),
        { 2: { mission: 'gold_80', effects: { runCompleteGold: 1 } }, 4: { effects: { waveGoldBonus: 1 } }, 5: { effects: { waveGoldBonus: 2 } } }),
    ],
  },
  // ───────────────────────── 7. ART OF WAR ─────────────────────────
  {
    def: SKILL_BRANCHES[6],
    costMult: 1.08,
    rootRequires: ['basic:1:0'],
    lanes: [
      lane('blades', 'Sharpened Blades', 'Every edge in Greyhaven is a little keener.', 'sword',
        line('dmgAll', 0.025, 0.025)),
      lane('art', 'Art of War', 'Discipline, timing, and the perfect killing blow.', 'crosshair',
        [
          { dmgAll: 0.04 },
          { critChance: 0.02, dmgAll: 0.04 },
          { asAll: 0.05, dmgAll: 0.04 },
          { critDamage: 0.15, critChance: 0.02 },
          { dmgAll: 0.09, asAll: 0.05 },
          { dmgAll: 0.12, critDamage: 0.3 },
        ],
        {
          0: { name: "Drillmaster's Codex", desc: 'A thin book, a loud whistle, and noticeably deadlier soldiers.', costOverride: 5 },
          1: { name: 'Precision Drills', desc: 'Strike where the armor ends.' },
          2: { name: 'Battle Rhythm', desc: 'The whole line attacks as one heartbeat.' },
          3: { name: 'Killing Blow', desc: 'Critical strikes land with terrible weight.' },
          4: { name: "Warlord's Lessons", desc: 'Old campaigns become new strengths.' },
          5: { name: 'Art of War', desc: 'The codex is finished. Greyhaven writes the next chapter.' },
        },
        ["Drillmaster's Codex", 'Precision Drills', 'Battle Rhythm', 'Killing Blow', "Warlord's Lessons", 'Art of War'],
      ),
      lane('instinct', "Hunter's Instinct", 'Find the weak point. Then hit it twice as hard.', 'eye',
        mix(line('critChance', 0.012, 0.012), line('critDamage', 0.06, 0.06)),
        { 2: { mission: 'kills_100', effects: { dmgAll: 0.06 } } }),
    ],
  },
  // ───────────────────────── 8. AEGIS OF STONE ─────────────────────────
  {
    def: SKILL_BRANCHES[7],
    costMult: 1,
    rootRequires: ['basic:1:0'],
    lanes: [
      lane('battlements', 'High Battlements', 'Stone upon stone upon stubbornness.', 'shield',
        mix(line('townHp', 0.03, 0.03), line('townDR', 0.01, 0.01)),
        { 2: { mission: 'runs_3', effects: { townHp: 0.15 } } }),
      lane('stone', 'Stone Masons', 'Thicker walls, deeper wells, and a town that refuses to fall.', 'castle',
        [
          { townHp: 0.06 },
          { townRegen: 0.3 },
          { townHp: 0.08 },
          { townHp: 0.1, townDR: 0.03 },
          { townRegen: 0.6, townHp: 0.1 },
          { townDR: 0.06, townHp: 0.15 },
        ],
        {
          0: { name: 'Stone Masons', desc: 'Fresh mortar and thicker foundations for Greyhaven.', costOverride: 4 },
          1: { name: 'Watchtowers', desc: 'Repair crews patched into the town’s stonework mend 0.3 health per second.' },
          2: { name: 'Moat Works', desc: 'The outer ring is rebuilt in deeper, darker stone.' },
          3: { name: 'Inner Sanctum', desc: 'The heart of Greyhaven is reinforced against any siege.' },
          4: { name: 'Living Walls', desc: 'Masonry crews and wards knit the walls back together in battle.' },
          5: { name: 'Unbroken Aegis', desc: 'Greyhaven’s walls are spoken of in the same breath as mountains.' },
        },
        ['Stone Masons', 'Watchtowers', 'Moat Works', 'Inner Sanctum', 'Living Walls', 'Unbroken Aegis'],
      ),
      lane('beacons', 'Signal Fires', 'Beacons call volunteers to the wall.', 'flame',
        [
          { townRegen: 0.25 },
          { townRegen: 0.5 },
          { townRegen: 0.75 },
          { townRegen: 1.0, startGuards: 1 },
          { townRegen: 1.25 },
          { townRegen: 1.5, startGuards: 1 },
        ]),
    ],
  },
  // ───────────────────────── 9. GIANT SLAYER ─────────────────────────
  {
    def: SKILL_BRANCHES[8],
    costMult: 1.12,
    rootRequires: ['advanced:1:0'],
    lanes: [
      lane('trophy', 'Trophy Hunter', 'Every fallen giant leaves something valuable behind.', 'trophy',
        mix(line('bossRewardBonus', 0.05, 0.05), line('goldGain', 0.02, 0.02))),
      lane('lore', 'Giant Lore', 'Study the great beasts. Then teach them fear.', 'skull',
        [
          { bossDmg: 0.06 },
          { bossDmg: 0.08 },
          { bossRewardBonus: 0.1 },
          { bossDmg: 0.1, critChance: 0.02 },
          { bossRewardBonus: 0.15, bossDmg: 0.1 },
          { bossDmg: 0.15, dmgAll: 0.05 },
        ],
        {
          0: { name: 'Giant Lore', desc: 'Old bestiaries hold the secrets of every wave boss.', costOverride: 6 },
          1: { name: 'Weak Points', desc: 'Every giant has a seam, a scar, or a bad knee.' },
          2: { name: 'Break the Horde', desc: 'Bosses carry richer rewards when they fall.' },
          3: { name: "Slayer's Mark", desc: 'The mark finds the heart of every titan.' },
          4: { name: "Titan's Bane", desc: 'Weapons are blessed and quenched in giant blood.' },
          5: { name: 'Legend of Giants', desc: 'The giants now tell stories about Greyhaven.' },
        },
        ['Giant Lore', 'Weak Points', 'Break the Horde', "Slayer's Mark", "Titan's Bane", 'Legend of Giants'],
      ),
      lane('bane', "Giant's Bane", 'Bigger they are, harder you hit.', 'sword',
        line('bossDmg', 0.05, 0.05),
        { 2: { mission: 'bosses_3', effects: { bossRewardBonus: 0.2 } } }),
    ],
  },
  // ───────────────────────── 10. RELIC VAULT ─────────────────────────
  {
    def: SKILL_BRANCHES[9],
    costMult: 1.45,
    rootRequires: [],
    rootRequiresPrestige: 1,
    lanes: [
      lane('appraiser', "Appraiser's Eye", 'See the worth in every trinket.', 'eye',
        mix(line('relicDropBonus', 0.04, 0.04), line('relicPower', 0.02, 0.02))),
      lane('vault', 'Vault Studies', 'The vault opens. Its relics answer to those who understand them.', 'vault',
        [
          { relicDropBonus: 0.1 },
          { relicPower: 0.04 },
          { relicPower: 0.06 },
          { relicPower: 0.08, relicDropBonus: 0.05 },
          { relicPower: 0.1 },
          { relicPower: 0.15, relicDropBonus: 0.1 },
        ],
        {
          0: { name: 'Vault Charter', desc: 'Prestige once to awaken the Relic Vault. Relic Packs enter the Guild Market and relics join your collection. Auto-unlocks at Prestige I.', icon: 'vault', costOverride: 0, autoGrant: true },
          1: { name: 'Resonance Studies', desc: 'Relics of a kind call to one another across your slots.' },
          2: { name: "Curator's Oath", desc: 'Open 6 Relic Packs. The vault rewards its curator with +1 relic slot and stronger relic effects.', mission: 'relic_packs_6', effects: { relicSlots: 1 } },
          3: { name: 'Soulforged Bonds', desc: 'Relics remember the hands that carry them into each new life.' },
          4: { name: 'Vault Ascendant', desc: 'The vault’s deepest shelves open. Their relics burn brighter.', costFolium: 1, effects: { relicPower: 0.05 } },
          5: { name: 'Infinite Reliquary', desc: 'There is always another shelf. Always another relic.', costFolium: 3 },
        },
        ['Vault Charter', 'Resonance Studies', "Curator's Oath", 'Soulforged Bonds', 'Vault Ascendant', 'Infinite Reliquary'],
      ),
      lane('keepers', 'Vault Keepers', 'The keepers lend their strength to every relic.', 'lock',
        line('relicPower', 0.025, 0.025)),
    ],
  },
  // ───────────────────────── 11. ETERNAL GRAVE ─────────────────────────
  {
    def: SKILL_BRANCHES[10],
    costMult: 1.35,
    rootRequires: ['relics:1:0'],
    rootRequiresPrestige: 1,
    lanes: [
      lane('offerings', 'Ashen Offerings', 'Offerings to the grave return as Folium.', 'flame',
        mix(line('foliumGain', 0.03, 0.03), line('diamondGain', 0.015, 0.015))),
      lane('covenant', 'Eternal Covenant', 'Bind your legacy to the graveyard and grow stronger each life.', 'landmark',
        [
          { diamondGain: 0.08 },
          { foliumGain: 0.06 },
          { prestigeDiamondGain: 0.05, diamondGain: 0.05 },
          { foliumGain: 0.08, prestigeRewardGain: 0.08 },
          { diamondGain: 0.1 },
          { prestigeRewardGain: 0.15 },
        ],
        {
          0: { name: 'Heir of the Grave', desc: 'The graveyard recognizes you as its heir. Diamonds flow more freely.', costOverride: 8 },
          1: { name: 'Deep Roots', desc: 'Folium gathers where the roots of the grave run deep.' },
          2: { name: 'Diamond Legacy', desc: 'Each Prestige level adds +5% more diamonds and +5% base diamond gain.' },
          3: { name: 'Eternal Covenant', desc: 'The covenant increases Folium gain and all prestige payouts.' },
          4: { name: 'Grave Sovereign', desc: 'Every past life adds weight to your name.', costFolium: 1 },
          5: { name: 'Deathless Dynasty', desc: 'Your line will outlast the stars. Prestige payouts rise by 15%.', costFolium: 3 },
        },
        ['Heir of the Grave', 'Deep Roots', 'Diamond Legacy', 'Eternal Covenant', 'Grave Sovereign', 'Deathless Dynasty'],
      ),
      lane('echoes', 'Eternal Echoes', 'Each life echoes louder than the last.', 'sparkles',
        mix(line('prestigeFoliumGain', 0.02, 0.02), line('prestigeRewardGain', 0.02, 0.02))),
    ],
  },
  // ───────────────────────── 12. OATHBOUND ─────────────────────────
  {
    def: SKILL_BRANCHES[11],
    costMult: 1,
    rootRequires: [],
    lanes: [
      lane('enduring', 'Enduring Oath', 'Sworn shields and stubborn walls.', 'shield',
        mix(line('hpAll', 0.04, 0.04), line('townHp', 0.02, 0.02))),
      lane('oath', 'Oathbound', 'Swear great deeds. The graveyard remembers, and rewards.', 'scrolltext',
        [
          { goldStart: 1 },
          { dmgAll: 0.1 },
          { townHp: 0.15 },
          { bossDmg: 0.15 },
          { goldStart: 1, startGuards: 1 },
          { diamondGain: 0.15, foliumGain: 0.1 },
        ],
        {
          0: { name: 'First Oath', desc: 'Open 25 packs of any type. Your first sworn oath adds +1 starting gold allowance.', mission: 'open_any_25', costOverride: 0 },
          1: { name: 'Oath of the Slayer', desc: 'Defeat 200 enemies. Every soldier hits 10% harder.', mission: 'kills_200', costOverride: 0 },
          2: { name: 'Oath of the Wall', desc: 'Clear 9 waves. Greyhaven’s health rises 15%.', mission: 'waves_9', costOverride: 0 },
          3: { name: 'Oath of Giants', desc: 'Defeat 6 wave bosses. All damage to bosses rises 15%.', mission: 'bosses_6', costOverride: 0 },
          4: { name: 'Oath of the Collector', desc: 'Discover 18 unique troop cards. Gain +1 starting gold and +1 starting Town Guard.', mission: 'troops_18', costOverride: 0 },
          5: { name: 'Oath of Eternity', desc: 'Earn 40 Folium Diamonds. Diamonds rise 15% and Folium rises 10%.', mission: 'folium_40', costOverride: 0 },
        },
        ['First Oath', 'Oath of the Slayer', 'Oath of the Wall', 'Oath of Giants', 'Oath of the Collector', 'Oath of Eternity'],
      ),
      lane('zealous', 'Zealous Oath', 'Sworn blades strike faster.', 'swords',
        mix(line('dmgAll', 0.03, 0.03), line('asAll', 0.02, 0.02))),
    ],
  },
  // ───────────────────────── 13. COMMANDER'S HAND ─────────────────────────
  {
    def: { id: 'tap', name: "Commander's Hand", short: 'Hand', description: 'Strike the field yourself. Tap enemies to deal direct damage.', color: '#f08a58', icon: 'mousepointerclick', index: 12 },
    costMult: 1,
    rootRequires: ['basic:1:0'],
    lanes: [
      lane('tapdmg', 'Warlord\'s Strike', 'Your hand hits harder with every oath sworn.', 'crosshair',
        line('tapDamage', 0.25, 0.25),
        { 0: { name: 'First Strike', desc: 'A commander\'s blow lands true.', costOverride: 4 } }),
      lane('tapcore', "Commander's Hand", 'The art of striking the foe with your own will.', 'hand',
        [
          { tapDamage: 0.15, tapRadius: 0.1, tapCooldown: 0.04 },
          { tapDamage: 0.2, tapRadius: 0.12, tapCooldown: 0.05 },
          { tapDamage: 0.25, tapRadius: 0.15, tapCooldown: 0.06 },
          { tapDamage: 0.3, tapRadius: 0.18, tapCooldown: 0.07 },
          { tapDamage: 0.35, tapRadius: 0.2, tapCooldown: 0.08 },
          { tapDamage: 0.4, tapRadius: 0.25, tapCooldown: 0.1 },
        ],
        {
          0: { name: 'Commander\'s Hand', desc: 'The commander learns to strike the foe directly.', costOverride: 6, icon: 'hand' },
          1: { name: 'Steady Hand', desc: 'Each strike lands a little faster.' },
          2: { name: 'Wider Sweep', desc: 'The blow reaches farther across the field.' },
          3: { name: 'Heavy Hand', desc: 'The weight of the strike grows.' },
          4: { name: 'Storm Hand', desc: 'The hand moves like lightning.' },
          5: { name: 'God Hand', desc: 'The commander strikes as a force of nature.' },
        },
        ["Commander's Hand", 'Steady Hand', 'Wider Sweep', 'Heavy Hand', 'Storm Hand', 'God Hand'],
      ),
      lane('tapreach', 'Reach & Speed', 'Each blow covers more ground and returns sooner.', 'maximize',
        mix(line('tapRadius', 0.3, 0.3), line('tapCooldown', 0.06, 0.06)),
        { 0: { name: 'Reach', desc: 'The first reach of the commander\'s hand.', costOverride: 4 } }),
    ],
  },
];

// Balance pass: late tiers (IV and V) cost less so one full branch takes fewer runs.
// Old curve was [3, 7, 13, 24, 42, 70]. Early tiers are unchanged.
const BASE_COST = [3, 7, 13, 22, 36, 56];
const LANE_COST_MULT = [0.9, 1, 0.95];
const LANE_OFFSET = [-66, 0, 66];
const BRANCH_ARC = (Math.PI * 2) / SKILL_BRANCHES.length;
const BASE_RADIUS = 250;
const TIER_STEP = 88;

function nodePosition(branchIndex: number, laneIndex: number, tier: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + branchIndex * BRANCH_ARC;
  const radius = BASE_RADIUS + tier * TIER_STEP;
  const rx = Math.cos(angle);
  const ry = Math.sin(angle);
  const px = -Math.sin(angle);
  const py = Math.cos(angle);
  const off = LANE_OFFSET[laneIndex];
  return { x: Math.round(rx * radius + px * off), y: Math.round(ry * radius + py * off) };
}

function buildNodes(): SkillNodeDef[] {
  const nodes: SkillNodeDef[] = [];
  for (const spec of BRANCH_SPECS) {
    const b = spec.def;
    for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
      const l = spec.lanes[laneIndex];
      for (let tier = 0; tier < 6; tier++) {
        const extra = l.extra?.[tier] ?? {};
        const id = `${b.id}:${laneIndex}:${tier}`;
        const name = extra.name ?? (laneIndex === 1 && l.names ? l.names[tier] : `${l.name}${tier > 0 ? ' ' + ROMAN_SUFFIX[tier] : ''}`);
        const isAuto = Boolean(extra.mission || extra.autoGrant);
        let cost = Math.round(BASE_COST[tier] * spec.costMult * LANE_COST_MULT[laneIndex] * (extra.costMult ?? 1));
        if (extra.costOverride !== undefined) cost = extra.costOverride;
        if (isAuto) cost = 0;
        const costFolium = isAuto ? 0 : extra.costFolium ?? 0;
        const requires: string[] = [];
        if (laneIndex === 1) {
          if (tier === 0) {
            requires.push(...spec.rootRequires);
          } else {
            requires.push(`${b.id}:1:${tier - 1}`);
            if (tier === 5 && spec.apexRequiresLeft !== false) requires.push(`${b.id}:0:4`);
          }
        } else {
          if (tier === 0) {
            requires.push(`${b.id}:1:0`);
          } else {
            requires.push(`${b.id}:${laneIndex}:${tier - 1}`);
            if (tier === 2 || tier === 4) requires.push(`${b.id}:1:${tier - 1}`);
          }
        }
        const pos = nodePosition(b.index, laneIndex, tier);
        nodes.push({
          id,
          branch: b.id,
          lane: laneIndex,
          tier,
          name,
          description: extra.desc ?? l.desc,
          icon: extra.icon ?? l.icon,
          effects: { ...l.effects[tier], ...(extra.effects ?? {}) },
          costDiamonds: cost,
          costFolium,
          requires,
          requiresPrestige: tier === 0 && laneIndex === 1 ? spec.rootRequiresPrestige : extra.autoGrant ? spec.rootRequiresPrestige : undefined,
          mission: extra.mission,
          unlockPack: extra.unlockPack,
          unlockTroop: extra.unlockTroop,
          unlockStructure: extra.unlockStructure,
          autoGrant: extra.autoGrant,
          x: pos.x,
          y: pos.y,
        });
      }
    }
  }
  return nodes;
}

export const SKILL_NODES: SkillNodeDef[] = buildNodes();
export const SKILL_NODE_BY_ID: Record<string, SkillNodeDef> = Object.fromEntries(SKILL_NODES.map((n) => [n.id, n]));
export const SKILL_BRANCH_BY_ID: Record<string, SkillBranchDef> = Object.fromEntries(SKILL_BRANCHES.map((b) => [b.id, b]));
export const SKILL_NODES_BY_BRANCH: Record<string, SkillNodeDef[]> = Object.fromEntries(
  SKILL_BRANCHES.map((b) => [b.id, SKILL_NODES.filter((n) => n.branch === b.id)]),
);

export const AUTO_SKILL_NODES: SkillNodeDef[] = SKILL_NODES.filter((n) => n.autoGrant || n.mission);
export const MISSION_SKILL_NODES: SkillNodeDef[] = SKILL_NODES.filter((n) => n.mission);

export const SKILL_EDGES: { from: string; to: string; cross: boolean }[] = [];
for (const node of SKILL_NODES) {
  for (const req of node.requires) {
    const from = SKILL_NODE_BY_ID[req];
    if (!from) {
      console.warn(`Missing prerequisite ${req} for ${node.id}`);
      continue;
    }
    SKILL_EDGES.push({ from: req, to: node.id, cross: from.branch !== node.branch });
  }
}

export const SKILL_TOTAL = SKILL_NODES.length;

export function branchAnchor(branchIndex: number): { x: number; y: number; angle: number } {
  const angle = -Math.PI / 2 + branchIndex * BRANCH_ARC;
  const radius = 782;
  return { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius), angle };
}

export function branchClusterCenter(branchIndex: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + branchIndex * BRANCH_ARC;
  const radius = 470;
  return { x: Math.round(Math.cos(angle) * radius), y: Math.round(Math.sin(angle) * radius) };
}

export function skillNodeUnlockLabel(node: SkillNodeDef): string | null {
  if (node.unlockPack) return `${node.unlockPack[0].toUpperCase() + node.unlockPack.slice(1)} Pack`;
  if (node.unlockTroop) return 'New troop card';
  return null;
}

export const INITIAL_VISIBLE_SKILL_COUNT = SKILL_TOTAL;
